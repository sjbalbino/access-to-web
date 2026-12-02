DROP POLICY IF EXISTS "bancos_select_all" ON public.bancos;
CREATE POLICY "bancos_select_tenant_members" ON public.bancos
FOR SELECT TO authenticated
USING (public.get_user_tenant_id() IS NOT NULL OR public.is_super_admin(auth.uid()));