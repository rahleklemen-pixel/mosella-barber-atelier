CREATE TABLE IF NOT EXISTS public.schedule_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id uuid NOT NULL REFERENCES public.barbers(id) ON DELETE CASCADE,
  day date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time > start_time),
  UNIQUE (barber_id, day, start_time)
);
CREATE INDEX IF NOT EXISTS schedule_overrides_barber_day_idx ON public.schedule_overrides (barber_id, day);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_overrides TO authenticated;
GRANT ALL ON public.schedule_overrides TO service_role;
ALTER TABLE public.schedule_overrides ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Own or admin overrides read" ON public.schedule_overrides;
CREATE POLICY "Own or admin overrides read" ON public.schedule_overrides FOR SELECT TO authenticated
  USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Own or admin overrides insert" ON public.schedule_overrides;
CREATE POLICY "Own or admin overrides insert" ON public.schedule_overrides FOR INSERT TO authenticated
  WITH CHECK (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Own or admin overrides update" ON public.schedule_overrides;
CREATE POLICY "Own or admin overrides update" ON public.schedule_overrides FOR UPDATE TO authenticated
  USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Own or admin overrides delete" ON public.schedule_overrides;
CREATE POLICY "Own or admin overrides delete" ON public.schedule_overrides FOR DELETE TO authenticated
  USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.app_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.app_settings TO authenticated;
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public reads settings" ON public.app_settings;
CREATE POLICY "Public reads settings" ON public.app_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins manage settings" ON public.app_settings;
CREATE POLICY "Admins manage settings" ON public.app_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins insert settings" ON public.app_settings;
CREATE POLICY "Admins insert settings" ON public.app_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins delete settings" ON public.app_settings;
CREATE POLICY "Admins delete settings" ON public.app_settings FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.app_settings (key, value) VALUES
 ('contact', '{"address":"[Ulica in hišna številka]","city":"[Poštna številka in kraj], Slovenija","phone":"+386 [telefonska številka]","email":"[e-pošta]@[domena].si"}'),
 ('opening_hours', '[{"day":"Ponedeljek – Petek","time":"09:00 – 20:00"},{"day":"Sobota","time":"08:00 – 14:00"},{"day":"Nedelja","time":"Zaprto"}]')
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.slot_is_free(_barber uuid, _start timestamptz, _end timestamptz)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _local_start timestamp := _start AT TIME ZONE 'Europe/Ljubljana';
  _local_end timestamp := _end AT TIME ZONE 'Europe/Ljubljana';
  _day date := _local_start::date;
BEGIN
  IF _start < now() + interval '30 minutes' THEN RETURN false; END IF;
  IF _local_start::date <> (_local_end - interval '1 second')::date THEN RETURN false; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.working_hours w
    WHERE w.barber_id = _barber AND w.is_working
      AND w.weekday = extract(isodow FROM _local_start)
      AND w.start_time <= _local_start::time AND w.end_time >= _local_end::time
  ) AND NOT EXISTS (
    SELECT 1 FROM public.schedule_overrides o
    WHERE o.barber_id = _barber AND o.day = _day
      AND o.start_time <= _local_start::time AND o.end_time >= _local_end::time
  ) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.availability_blocks a WHERE a.barber_id = _barber AND a.start_at < _end AND a.end_at > _start) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.bookings b WHERE b.barber_id = _barber AND b.status IN ('pending','confirmed') AND b.start_at < _end AND b.end_at > _start) THEN RETURN false; END IF;
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.get_available_slots(_barber uuid, _service uuid, _day date)
RETURNS TABLE (slot_start timestamptz, barber_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _dur int;
BEGIN
  SELECT duration_minutes INTO _dur FROM public.services WHERE id = _service AND is_active;
  IF _dur IS NULL OR _day > current_date + 90 THEN RETURN; END IF;
  RETURN QUERY
  SELECT DISTINCT ON (s.t, s.b) s.t, s.b
  FROM (
    SELECT b.id AS b, (g AT TIME ZONE 'Europe/Ljubljana') AS t, b.sort_order
    FROM public.barbers b
    JOIN public.working_hours w ON w.barber_id = b.id AND w.is_working AND w.weekday = extract(isodow FROM _day)
    CROSS JOIN LATERAL (
      SELECT g FROM generate_series(_day + w.start_time, _day + w.end_time - make_interval(mins => _dur), interval '30 minutes') g
    ) s2
    WHERE b.is_active
    UNION ALL
    SELECT b.id AS b, (g AT TIME ZONE 'Europe/Ljubljana') AS t, b.sort_order
    FROM public.barbers b
    JOIN public.schedule_overrides o ON o.barber_id = b.id AND o.day = _day
    CROSS JOIN LATERAL (
      SELECT g FROM generate_series(_day + o.start_time, _day + o.end_time - make_interval(mins => _dur), interval '30 minutes') g
    ) s3
    WHERE b.is_active
  ) s
  WHERE (_barber IS NULL OR s.b = _barber)
    AND public.slot_is_free(s.b, s.t, s.t + make_interval(mins => _dur))
  ORDER BY s.t, s.b, s.sort_order;
END $$;
REVOKE EXECUTE ON FUNCTION public.slot_is_free(uuid, timestamptz, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.slot_is_free(uuid, timestamptz, timestamptz) TO service_role;
REVOKE EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) FROM public;
GRANT EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) TO anon, authenticated, service_role;