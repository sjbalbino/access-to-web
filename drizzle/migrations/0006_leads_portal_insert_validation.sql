DROP POLICY IF EXISTS "Qualquer visitante pode enviar lead" ON public.leads_portal;
CREATE POLICY "Qualquer visitante pode enviar lead" ON public.leads_portal
FOR INSERT TO anon, authenticated
WITH CHECK (
  status = 'novo' AND origem = 'portal'
  AND length(btrim(nome)) BETWEEN 2 AND 150
  AND length(email) <= 255 AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  AND coalesce(length(empresa),0) <= 200
  AND coalesce(length(telefone),0) <= 30
  AND coalesce(length(cidade),0) <= 120
  AND coalesce(length(uf),0) <= 2
  AND coalesce(length(qtd_produtores),0) <= 50
  AND coalesce(length(mensagem),0) <= 2000
);