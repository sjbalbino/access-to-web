-- Rastreamento de campanhas de redes sociais nos leads do portal.
-- Guarda a origem da campanha (utm_source / utm_medium / utm_campaign) e a página
-- onde o visitante preencheu o formulário, sem alterar o fluxo atual de inserção.

ALTER TABLE public.leads_portal
  ADD COLUMN IF NOT EXISTS utm_source TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign TEXT,
  ADD COLUMN IF NOT EXISTS pagina_origem TEXT;

CREATE INDEX IF NOT EXISTS idx_leads_portal_utm_source ON public.leads_portal (utm_source);
CREATE INDEX IF NOT EXISTS idx_leads_portal_campanha ON public.leads_portal (utm_campaign);

-- Recria a policy de inserção pública incluindo os novos campos (limites de tamanho).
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
  AND coalesce(length(utm_source),0) <= 80
  AND coalesce(length(utm_medium),0) <= 80
  AND coalesce(length(utm_campaign),0) <= 120
  AND coalesce(length(pagina_origem),0) <= 200
);
