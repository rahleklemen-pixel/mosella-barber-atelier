/*
# MOSELLA STUDIO — Booking core schema

1. New Tables
- `profiles`: staff profile rows, one per auth user. Holds full_name and email.
- `user_roles`: role assignments ('admin' or 'barber') per user.
- `barbers`: public barber profiles shown on the website (name, title, bio,
  specialties, photo, active flag, sort order). Optionally linked to a staff
  profile (profile_id) so a barber can log in and manage their own calendar.
- `services`: bookable services (name, category, description, duration,
  price, active flag, sort order).
- `working_hours`: per barber, per weekday (ISO 1=Mon..7=Sun) working window
  with start/end time and an is_working switch.
- `availability_blocks`: per barber time ranges that are blocked (breaks,
  holidays, day off, sick leave). Whole-day blocking = a block spanning the
  full day.
- `bookings`: customer appointments (barber, service, customer name/email/
  phone, start, end, status, request key for idempotency, client ip).
- `calendar_connections`: per barber external calendar connection metadata
  (provider 'google', calendar email, encrypted token reference). No plaintext
  tokens are ever stored here.

2. New Functions (SECURITY DEFINER, locked search_path)
- `has_role(_user_id, _role)`: role check used by policies.
- `current_barber_id()`: the barber row belonging to the signed-in user.
- `slot_is_free(_barber, _start, _end)`: true when the slot is inside the
  barber's working hours, at least 30 minutes in the future, not blocked and
  not overlapping an active booking (Europe/Ljubljana time).
- `get_available_slots(_barber, _service, _day)`: bookable start times for a
  day, in 15-minute increments inside working hours, for one barber or all
  barbers. Returns only times and barber ids — never customer data.
- `create_booking(...)`: server-only booking creation with idempotency
  (request key), hourly rate limit per email/IP, duplicate-time check per
  email, automatic barber selection when 'any barber' is chosen, and an
  exclusion constraint fallback that turns race-condition overlaps into a
  friendly SLOT_TAKEN error.
- `bootstrap_first_admin(_email)`: promotes the first confirmed account to
  admin; refuses once any admin exists.
- `handle_new_user()`: trigger creating a profile row on signup.
- `guard_booking_update()`: trigger — non-admin staff may only change a
  booking's status, not its data.

3. New Constraints
- `bookings_no_overlap`: database-level EXCLUDE constraint preventing two
  active bookings for the same barber with overlapping times, even when two
  customers try to book the same slot at the same moment.

4. Security
- RLS enabled on every table.
- anon (website visitors): read active barbers + active services, read the
  public slot list function. Nothing else.
- authenticated (staff): manage own working hours, blocks, and booking
  statuses; admins manage everything (barbers, services, all bookings).
- service_role: full access for trusted server-side code.
- Explicit GRANTs per table for exactly the roles and verbs needed.
- EXECUTE revoked from PUBLIC/anon on all privileged functions.

5. Notes
- Seeded six demo services (marked is_demo) so the booking page has real
  data on first run; the admin can edit or delete them in the dashboard.
- Timezone: Europe/Ljubljana is used for all slot calculations.
*/

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE public.app_role AS ENUM ('admin', 'barber');
CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'cancelled', 'completed', 'no_show');

-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- user_roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- barbers
CREATE TABLE public.barbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 80),
  title text NOT NULL DEFAULT 'Barber' CHECK (char_length(title) <= 60),
  bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 1000),
  specialties text[] NOT NULL DEFAULT '{}',
  photo_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, display_name, title, bio, specialties, photo_url, is_active, sort_order) ON public.barbers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.barbers TO authenticated;
GRANT ALL ON public.barbers TO service_role;
ALTER TABLE public.barbers ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_barber_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.barbers WHERE profile_id = auth.uid()
$$;

-- services
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  category text NOT NULL DEFAULT '' CHECK (char_length(category) <= 40),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  duration_minutes int NOT NULL CHECK (duration_minutes BETWEEN 5 AND 480),
  price numeric(8,2) NOT NULL CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.services TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- working_hours
CREATE TABLE public.working_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id uuid NOT NULL REFERENCES public.barbers(id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7), -- ISO: 1 = Monday
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_working boolean NOT NULL DEFAULT true,
  CHECK (end_time > start_time),
  UNIQUE (barber_id, weekday)
);
CREATE INDEX ON public.working_hours (barber_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.working_hours TO authenticated;
GRANT ALL ON public.working_hours TO service_role;
ALTER TABLE public.working_hours ENABLE ROW LEVEL SECURITY;

-- availability_blocks
CREATE TABLE public.availability_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id uuid NOT NULL REFERENCES public.barbers(id) ON DELETE CASCADE,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  reason text NOT NULL DEFAULT '' CHECK (char_length(reason) <= 200),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_at > start_at)
);
CREATE INDEX ON public.availability_blocks (barber_id, start_at, end_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability_blocks TO authenticated;
GRANT ALL ON public.availability_blocks TO service_role;
ALTER TABLE public.availability_blocks ENABLE ROW LEVEL SECURITY;

-- bookings
CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id uuid NOT NULL REFERENCES public.barbers(id) ON DELETE RESTRICT,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE RESTRICT,
  customer_name text NOT NULL CHECK (char_length(customer_name) BETWEEN 2 AND 100),
  customer_email text NOT NULL CHECK (char_length(customer_email) <= 255),
  customer_phone text NOT NULL CHECK (char_length(customer_phone) BETWEEN 6 AND 30),
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status public.booking_status NOT NULL DEFAULT 'confirmed',
  request_key uuid UNIQUE,
  client_ip text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_at > start_at),
  CONSTRAINT bookings_no_overlap EXCLUDE USING gist (
    barber_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&
  ) WHERE (status IN ('pending', 'confirmed'))
);
CREATE INDEX ON public.bookings (barber_id, start_at);
CREATE INDEX ON public.bookings (start_at);
CREATE INDEX ON public.bookings (lower(customer_email), created_at);
CREATE INDEX ON public.bookings (client_ip, created_at);
GRANT SELECT, UPDATE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- calendar_connections (no plaintext tokens; reference only)
CREATE TABLE public.calendar_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id uuid NOT NULL REFERENCES public.barbers(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'google' CHECK (provider IN ('google')),
  calendar_email text,
  encrypted_token_reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (barber_id, provider)
);
GRANT SELECT (id, barber_id, provider, calendar_email, created_at) ON public.calendar_connections TO authenticated;
GRANT ALL ON public.calendar_connections TO service_role;
ALTER TABLE public.calendar_connections ENABLE ROW LEVEL SECURITY;

-- ===== Policies =====
CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "Own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins assign roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins remove roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin') AND user_id <> auth.uid());

CREATE POLICY "Public reads active barbers" ON public.barbers FOR SELECT TO anon USING (is_active);
CREATE POLICY "Staff read barbers" ON public.barbers FOR SELECT TO authenticated USING (is_active OR profile_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins insert barbers" ON public.barbers FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update barbers" ON public.barbers FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete barbers" ON public.barbers FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Public reads active services" ON public.services FOR SELECT TO anon USING (is_active);
CREATE POLICY "Staff read services" ON public.services FOR SELECT TO authenticated USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins insert services" ON public.services FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update services" ON public.services FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete services" ON public.services FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Own or admin hours read" ON public.working_hours FOR SELECT TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin hours insert" ON public.working_hours FOR INSERT TO authenticated WITH CHECK (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin hours update" ON public.working_hours FOR UPDATE TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin')) WITH CHECK (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin hours delete" ON public.working_hours FOR DELETE TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Own or admin blocks read" ON public.availability_blocks FOR SELECT TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin blocks insert" ON public.availability_blocks FOR INSERT TO authenticated WITH CHECK (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin blocks update" ON public.availability_blocks FOR UPDATE TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin')) WITH CHECK (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin blocks delete" ON public.availability_blocks FOR DELETE TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Own or admin bookings read" ON public.bookings FOR SELECT TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Own or admin bookings update" ON public.bookings FOR UPDATE TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin')) WITH CHECK (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Own or admin calendar read" ON public.calendar_connections FOR SELECT TO authenticated USING (barber_id = public.current_barber_id() OR public.has_role(auth.uid(), 'admin'));

-- barbers may only change status of their bookings, not reassign them
CREATE OR REPLACE FUNCTION public.guard_booking_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NOT public.has_role(auth.uid(), 'admin') THEN
    IF NEW.barber_id <> OLD.barber_id OR NEW.service_id <> OLD.service_id OR NEW.start_at <> OLD.start_at
       OR NEW.end_at <> OLD.end_at OR NEW.customer_name <> OLD.customer_name OR NEW.customer_email <> OLD.customer_email
       OR NEW.customer_phone <> OLD.customer_phone THEN
      RAISE EXCEPTION 'Barbers may only change booking status';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER bookings_guard_update BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.guard_booking_update();

-- profile on signup (no role is ever assigned here)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data->>'full_name', ''), 120), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Initial admin: callable only by the server/database owner, only while no admin exists
CREATE OR REPLACE FUNCTION public.bootstrap_first_admin(_email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid;
BEGIN
  IF EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    RAISE EXCEPTION 'An admin already exists';
  END IF;
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(_email) AND email_confirmed_at IS NOT NULL;
  IF _uid IS NULL THEN RAISE EXCEPTION 'No confirmed account with that email'; END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'admin');
END $$;

-- ===== Availability & booking =====
CREATE OR REPLACE FUNCTION public.slot_is_free(_barber uuid, _start timestamptz, _end timestamptz)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _local_start timestamp := _start AT TIME ZONE 'Europe/Ljubljana';
  _local_end timestamp := _end AT TIME ZONE 'Europe/Ljubljana';
BEGIN
  IF _start < now() + interval '30 minutes' THEN RETURN false; END IF;
  IF _local_start::date <> (_local_end - interval '1 second')::date THEN RETURN false; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.working_hours w
    WHERE w.barber_id = _barber AND w.is_working
      AND w.weekday = extract(isodow FROM _local_start)
      AND w.start_time <= _local_start::time AND w.end_time >= _local_end::time
  ) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.availability_blocks a WHERE a.barber_id = _barber AND a.start_at < _end AND a.end_at > _start) THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.bookings b WHERE b.barber_id = _barber AND b.status IN ('pending','confirmed') AND b.start_at < _end AND b.end_at > _start) THEN RETURN false; END IF;
  RETURN true;
END $$;

-- Public slot list: returns only times, never customer data
CREATE OR REPLACE FUNCTION public.get_available_slots(_barber uuid, _service uuid, _day date)
RETURNS TABLE (slot_start timestamptz, barber_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _dur int;
BEGIN
  SELECT duration_minutes INTO _dur FROM public.services WHERE id = _service AND is_active;
  IF _dur IS NULL OR _day > current_date + 90 THEN RETURN; END IF;
  RETURN QUERY
  SELECT DISTINCT ON (s.t) s.t, b.id
  FROM public.barbers b
  JOIN public.working_hours w ON w.barber_id = b.id AND w.is_working AND w.weekday = extract(isodow FROM _day)
  CROSS JOIN LATERAL (
    SELECT ((_day + g) AT TIME ZONE 'Europe/Ljubljana') AS t
    FROM generate_series(w.start_time::interval, w.end_time::interval - make_interval(mins => _dur), interval '15 minutes') g
  ) s
  WHERE b.is_active AND (_barber IS NULL OR b.id = _barber)
    AND public.slot_is_free(b.id, s.t, s.t + make_interval(mins => _dur))
  ORDER BY s.t, b.sort_order, b.id;
END $$;

-- Server-only booking creation (service_role)
CREATE OR REPLACE FUNCTION public.create_booking(
  _barber uuid, _service uuid, _start timestamptz,
  _name text, _email text, _phone text, _request_key uuid, _ip text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _dur int; _end timestamptz; _id uuid; _chosen uuid := _barber;
BEGIN
  SELECT id INTO _id FROM public.bookings WHERE request_key = _request_key;
  IF _id IS NOT NULL THEN RETURN _id; END IF;

  SELECT duration_minutes INTO _dur FROM public.services WHERE id = _service AND is_active;
  IF _dur IS NULL THEN RAISE EXCEPTION 'SERVICE_UNAVAILABLE'; END IF;
  _end := _start + make_interval(mins => _dur);

  IF (SELECT count(*) FROM public.bookings WHERE created_at > now() - interval '1 hour'
      AND (lower(customer_email) = lower(_email) OR (_ip IS NOT NULL AND client_ip = _ip))) >= 3 THEN
    RAISE EXCEPTION 'RATE_LIMITED';
  END IF;
  IF EXISTS (SELECT 1 FROM public.bookings WHERE lower(customer_email) = lower(_email)
      AND status IN ('pending','confirmed') AND start_at < _end AND end_at > _start) THEN
    RAISE EXCEPTION 'DUPLICATE';
  END IF;

  IF _chosen IS NULL THEN
    SELECT b.id INTO _chosen FROM public.barbers b
    WHERE b.is_active AND public.slot_is_free(b.id, _start, _end)
    ORDER BY b.sort_order, b.id LIMIT 1;
  ELSIF NOT EXISTS (SELECT 1 FROM public.barbers WHERE id = _chosen AND is_active)
     OR NOT public.slot_is_free(_chosen, _start, _end) THEN
    _chosen := NULL;
  END IF;
  IF _chosen IS NULL THEN RAISE EXCEPTION 'SLOT_TAKEN'; END IF;

  BEGIN
    INSERT INTO public.bookings (barber_id, service_id, customer_name, customer_email, customer_phone, start_at, end_at, request_key, client_ip)
    VALUES (_chosen, _service, _name, lower(_email), _phone, _start, _end, _request_key, _ip)
    RETURNING id INTO _id;
  EXCEPTION WHEN exclusion_violation THEN
    RAISE EXCEPTION 'SLOT_TAKEN';
  WHEN unique_violation THEN
    SELECT id INTO _id FROM public.bookings WHERE request_key = _request_key;
  END;
  RETURN _id;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE roles && array['public','anon']::name[] AND concat(qual, ' ', with_check) ~ '(^|[^A-Za-z0-9_.]|public\.)has_role\(') THEN
    RAISE EXCEPTION 'a policy that calls has_role still applies to anon';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.current_barber_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_barber_id() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.bootstrap_first_admin(text) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_booking(uuid, uuid, timestamptz, text, text, text, uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, uuid, timestamptz, text, text, text, uuid, text) TO service_role;
REVOKE EXECUTE ON FUNCTION public.slot_is_free(uuid, timestamptz, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.slot_is_free(uuid, timestamptz, timestamptz) TO service_role;
REVOKE EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) FROM public;
GRANT EXECUTE ON FUNCTION public.get_available_slots(uuid, uuid, date) TO anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;

-- Demo services (clearly marked, editable)
INSERT INTO public.services (name, category, description, duration_minutes, price, is_demo, sort_order) VALUES
 ('Signature Cut', 'Striženje', 'Posvet, natančno striženje s škarjami in strojčkom, umivanje in styling.', 45, 35, true, 1),
 ('Skin Fade', 'Striženje', 'Brezhiben prehod do kože z ostrim zaključkom linij.', 40, 32, true, 2),
 ('Beard Sculpt', 'Brada', 'Oblikovanje brade, topla brisača, britje kontur z britvijo in olje.', 30, 25, true, 3),
 ('Royal Shave', 'Britje', 'Tradicionalno mokro britje z vročimi brisačami in pomirjajočo nego.', 40, 30, true, 4),
 ('Cut & Beard Ritual', 'Paket', 'Celovito striženje in oblikovanje brade v enem obisku.', 75, 55, true, 5),
 ('Junior Cut', 'Striženje', 'Striženje za mlade gospode do 12. leta.', 30, 20, true, 6);