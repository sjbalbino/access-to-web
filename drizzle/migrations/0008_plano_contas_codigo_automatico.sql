CREATE OR REPLACE FUNCTION public.set_plano_contas_codigo()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.codigo IS NULL OR btrim(NEW.codigo) = '' THEN
    PERFORM pg_advisory_xact_lock(hashtext('plano_contas_codigo:' || COALESCE(NEW.tenant_id::text, '')));
    SELECT (COALESCE(MAX(codigo::bigint), 0) + 1)::text INTO NEW.codigo
    FROM public.plano_contas_gerencial
    WHERE tenant_id IS NOT DISTINCT FROM NEW.tenant_id AND codigo ~ '^[0-9]{1,15}$';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER set_plano_contas_codigo
BEFORE INSERT ON public.plano_contas_gerencial
FOR EACH ROW EXECUTE FUNCTION public.set_plano_contas_codigo();