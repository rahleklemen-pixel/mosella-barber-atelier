DROP POLICY IF EXISTS "Public reads settings" ON public.app_settings;

CREATE POLICY "Public reads public settings" ON public.app_settings
  FOR SELECT TO anon
  USING (key IN ('contact', 'opening_hours'));

CREATE POLICY "Staff read settings" ON public.app_settings
  FOR SELECT TO authenticated
  USING (
    key IN ('contact', 'opening_hours')
    OR (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );