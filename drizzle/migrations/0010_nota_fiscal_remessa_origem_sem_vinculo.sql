ALTER TABLE public.notas_fiscais DROP CONSTRAINT IF EXISTS notas_fiscais_remessa_venda_id_fkey;
NOTIFY pgrst, 'reload schema';