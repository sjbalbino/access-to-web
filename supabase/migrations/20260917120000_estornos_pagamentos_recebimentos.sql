-- ============================================================================
-- ESTORNOS DE PAGAMENTOS (contas a pagar) E RECEBIMENTOS (contas a receber)
--
-- O estorno NÃO apaga a baixa: ela continua no histórico, marcada como
-- estornada, com motivo, data e usuário responsável. Os saldos dos títulos
-- são recalculados automaticamente (trigger) desconsiderando as estornadas.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) Marcadores de estorno nas baixas
-- ---------------------------------------------------------------------------
ALTER TABLE public.contas_pagar_baixas
  ADD COLUMN IF NOT EXISTS estornada BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS estorno_motivo TEXT,
  ADD COLUMN IF NOT EXISTS estorno_data TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS estorno_usuario UUID,
  ADD COLUMN IF NOT EXISTS estorno_usuario_nome TEXT;

ALTER TABLE public.contas_receber_baixas
  ADD COLUMN IF NOT EXISTS estornada BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS estorno_motivo TEXT,
  ADD COLUMN IF NOT EXISTS estorno_data TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS estorno_usuario UUID,
  ADD COLUMN IF NOT EXISTS estorno_usuario_nome TEXT;

CREATE INDEX IF NOT EXISTS idx_cpb_estornada ON public.contas_pagar_baixas(conta_id, estornada);
CREATE INDEX IF NOT EXISTS idx_crb_estornada ON public.contas_receber_baixas(conta_id, estornada);

-- ---------------------------------------------------------------------------
-- 2) Recálculo dos títulos ignorando baixas estornadas
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.recalc_conta_receber(_conta_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_pago NUMERIC; v_orig NUMERIC; v_status TEXT;
BEGIN
  SELECT COALESCE(SUM(valor_pago + juros + multa - desconto), 0) INTO v_pago
    FROM contas_receber_baixas
   WHERE conta_id = _conta_id AND COALESCE(estornada, false) = false;
  SELECT valor_original, status INTO v_orig, v_status FROM contas_receber WHERE id = _conta_id;
  IF v_status = 'cancelado' THEN RETURN; END IF;
  UPDATE contas_receber SET valor_pago = v_pago,
    status = CASE WHEN v_pago <= 0 THEN 'aberto' WHEN v_pago >= v_orig THEN 'pago' ELSE 'parcial' END
  WHERE id = _conta_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalc_conta_pagar(_conta_id UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_pago NUMERIC; v_orig NUMERIC; v_status TEXT;
BEGIN
  SELECT COALESCE(SUM(valor_pago + juros + multa - desconto), 0) INTO v_pago
    FROM contas_pagar_baixas
   WHERE conta_id = _conta_id AND COALESCE(estornada, false) = false;
  SELECT valor_original, status INTO v_orig, v_status FROM contas_pagar WHERE id = _conta_id;
  IF v_status = 'cancelado' THEN RETURN; END IF;
  UPDATE contas_pagar SET valor_pago = v_pago,
    status = CASE WHEN v_pago <= 0 THEN 'aberto' WHEN v_pago >= v_orig THEN 'pago' ELSE 'parcial' END
  WHERE id = _conta_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- 3) Histórico/auditoria dos estornos
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.estornos_financeiros (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo TEXT NOT NULL CHECK (tipo IN ('pagar', 'receber')),
  baixa_id UUID NOT NULL,
  conta_id UUID NOT NULL,
  granja_id UUID REFERENCES public.granjas(id) ON DELETE SET NULL,
  valor_estornado NUMERIC(15,2) NOT NULL DEFAULT 0,
  data_estorno DATE NOT NULL DEFAULT CURRENT_DATE,
  motivo TEXT NOT NULL,
  usuario_id UUID,
  usuario_nome TEXT,
  revertido_em TIMESTAMPTZ,
  revertido_por UUID,
  revertido_por_nome TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_estornos_tipo_data ON public.estornos_financeiros(tipo, data_estorno DESC);
CREATE INDEX IF NOT EXISTS idx_estornos_baixa ON public.estornos_financeiros(baixa_id);
CREATE INDEX IF NOT EXISTS idx_estornos_granja ON public.estornos_financeiros(granja_id);

ALTER TABLE public.estornos_financeiros ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.estornos_financeiros TO authenticated;
GRANT ALL ON public.estornos_financeiros TO service_role;

DROP POLICY IF EXISTS "estornos_select" ON public.estornos_financeiros;
DROP POLICY IF EXISTS "estornos_insert" ON public.estornos_financeiros;
DROP POLICY IF EXISTS "estornos_update" ON public.estornos_financeiros;
DROP POLICY IF EXISTS "estornos_delete" ON public.estornos_financeiros;

CREATE POLICY "estornos_select" ON public.estornos_financeiros
  FOR SELECT TO authenticated
  USING (granja_id IS NULL OR public.granja_belongs_to_tenant(granja_id));

CREATE POLICY "estornos_insert" ON public.estornos_financeiros
  FOR INSERT TO authenticated
  WITH CHECK (public.can_edit(auth.uid()) AND (granja_id IS NULL OR public.granja_belongs_to_tenant(granja_id)));

CREATE POLICY "estornos_update" ON public.estornos_financeiros
  FOR UPDATE TO authenticated
  USING (public.can_edit(auth.uid()) AND (granja_id IS NULL OR public.granja_belongs_to_tenant(granja_id)));

CREATE POLICY "estornos_delete" ON public.estornos_financeiros
  FOR DELETE TO authenticated
  USING ((public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gerente'))
         AND (granja_id IS NULL OR public.granja_belongs_to_tenant(granja_id)));
