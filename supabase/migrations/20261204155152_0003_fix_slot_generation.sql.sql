/*
# Fix slot generation (generate_series over timestamps, not intervals)

Postgres has no generate_series(interval, interval, interval). The slot
function now generates candidate times as local timestamps
(date + time), stepping 30 minutes, and converts to timestamptz using the
Europe/Ljubljana zone. Same logic for extra override windows.
*/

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
    -- weekly working hours (local wall-clock times on the requested day)
    SELECT b.id AS b, (g AT TIME ZONE 'Europe/Ljubljana') AS t, b.sort_order
    FROM public.barbers b
    JOIN public.working_hours w ON w.barber_id = b.id AND w.is_working AND w.weekday = extract(isodow FROM _day)
    CROSS JOIN LATERAL (
      SELECT g FROM generate_series(_day + w.start_time, _day + w.end_time - make_interval(mins => _dur), interval '30 minutes') g
    ) s2
    WHERE b.is_active
    UNION ALL
    -- extra windows for this exact day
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
  ORDER BY s.t, s.sort_order, s.b;
END $$;