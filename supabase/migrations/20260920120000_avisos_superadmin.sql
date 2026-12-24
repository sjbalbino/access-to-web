-- Avisos para o super administrador:
--  * 'cadastro' -> novo usuário se cadastrou e aguarda liberação
--  * 'demo'     -> alguém entrou no ambiente de demonstração
--  * 'lead'     -> contato/solicitação enviada pelo portal público
-- Os avisos são criados por triggers no banco (leads_portal e profiles), então
-- funcionam independentemente de qual tela ou função gerou o registro.

CREATE TABLE IF NOT EXISTS public.avisos_superadmin (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('demo', 'cadastro', 'lead')),
  nome TEXT,
  email TEXT,
  telefone TEXT,
  empresa TEXT,
  mensagem TEXT,
  origem TEXT,
  referencia_id UUID,
  lida BOOLEAN NOT NULL DEFAULT false,
  lida_em TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_avisos_superadmin_created
  ON public.avisos_superadmin (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_avisos_superadmin_nao_lidos
  ON public.avisos_superadmin (created_at DESC) WHERE lida = false;

GRANT SELECT, UPDATE, DELETE ON public.avisos_superadmin TO authenticated;
GRANT ALL ON public.avisos_superadmin TO service_role;

ALTER TABLE public.avisos_superadmin ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Super admin vê avisos" ON public.avisos_superadmin;
CREATE POLICY "Super admin vê avisos"
ON public.avisos_superadmin FOR SELECT
TO authenticated
USING (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Super admin marca avisos como lidos" ON public.avisos_superadmin;
CREATE POLICY "Super admin marca avisos como lidos"
ON public.avisos_superadmin FOR UPDATE
TO authenticated
USING (public.is_super_admin(auth.uid()))
WITH CHECK (public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "Super admin exclui avisos" ON public.avisos_superadmin;
CREATE POLICY "Super admin exclui avisos"
ON public.avisos_superadmin FOR DELETE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- Trigger: novo lead / acesso à demonstração no portal
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.avisar_superadmin_lead()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.avisos_superadmin (tipo, nome, email, telefone, empresa, mensagem, origem, referencia_id)
  VALUES (
    CASE WHEN NEW.origem = 'demo' THEN 'demo' ELSE 'lead' END,
    NEW.nome,
    NEW.email,
    NEW.telefone,
    NEW.empresa,
    NEW.mensagem,
    NEW.origem,
    NEW.id
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_avisar_superadmin_lead ON public.leads_portal;
CREATE TRIGGER trg_avisar_superadmin_lead
AFTER INSERT ON public.leads_portal
FOR EACH ROW EXECUTE FUNCTION public.avisar_superadmin_lead();

-- ---------------------------------------------------------------------------
-- Trigger: novo cadastro pendente de liberação
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.avisar_superadmin_cadastro()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(NEW.ativo, false) = false
     AND COALESCE(NEW.is_super_admin_original, false) = false
     AND lower(COALESCE(NEW.email, '')) <> 'demo@sisagro.app' THEN
    INSERT INTO public.avisos_superadmin (tipo, nome, email, referencia_id)
    VALUES ('cadastro', NEW.nome, NEW.email, NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_avisar_superadmin_cadastro ON public.profiles;
CREATE TRIGGER trg_avisar_superadmin_cadastro
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.avisar_superadmin_cadastro();
