ALTER TABLE public.notas_fiscais ADD COLUMN safra_id uuid REFERENCES public.safras(id);
CREATE INDEX notas_fiscais_tenant_safra_idx ON public.notas_fiscais(tenant_id, safra_id);
COMMENT ON COLUMN public.notas_fiscais.safra_id IS 'Safra gerencial escolhida na NF-e para relatórios de venda da produção; não enviada ao XML fiscal.';
CREATE FUNCTION public.validar_nota_fiscal_safra() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
IF NEW.safra_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.safras s WHERE s.id = NEW.safra_id AND s.tenant_id = NEW.tenant_id) THEN
RAISE EXCEPTION 'A safra deve pertencer à mesma empresa da nota fiscal.' USING ERRCODE = '23514';
END IF;
RETURN NEW;
END $$;
CREATE TRIGGER trg_validar_nota_fiscal_safra BEFORE INSERT OR UPDATE ON public.notas_fiscais FOR EACH ROW EXECUTE FUNCTION public.validar_nota_fiscal_safra();