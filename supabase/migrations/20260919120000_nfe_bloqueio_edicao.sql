-- Bloqueio de edição concorrente da NF-e ("lock" por nota).
--
-- Contexto: dois operadores abriram a mesma nota ao mesmo tempo. Um autorizou a
-- NF-e e o outro, com a tela desatualizada (ainda mostrando "rascunho"), salvou
-- por cima e derrubou o status. Além da proteção de status já existente, agora
-- a nota fica "presa" ao operador que a abriu para edição: enquanto ele estiver
-- na tela, outro usuário entra em modo somente leitura e não consegue gravar.
--
-- Regras:
--  * O bloqueio é renovado automaticamente pelo formulário (heartbeat).
--  * Sem renovação por 3 minutos, o bloqueio expira sozinho (tela fechada,
--    queda de internet, navegador fechado etc.).
--  * Notas já autorizadas/canceladas não são bloqueadas (são somente leitura).
--  * O banco também recusa gravação de rascunho feita por quem não é o dono do
--    bloqueio — vale para qualquer caminho de gravação, não só para a tela.

ALTER TABLE public.notas_fiscais
  ADD COLUMN IF NOT EXISTS editando_por uuid,
  ADD COLUMN IF NOT EXISTS editando_por_nome text,
  ADD COLUMN IF NOT EXISTS editando_desde timestamptz;

CREATE INDEX IF NOT EXISTS idx_notas_fiscais_editando_por
  ON public.notas_fiscais (editando_por)
  WHERE editando_por IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Adquire (ou renova) o bloqueio de edição da nota para o usuário logado.
-- Retorna: { ok: true, status } quando o bloqueio é do usuário,
--          { ok: false, motivo: 'bloqueada', bloqueado_por, desde, status }
--          quando outro operador está com a nota aberta.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nfe_bloquear_edicao(p_nota_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_nome   text;
  v_nota   record;
  v_ttl    interval := interval '3 minutes';
  v_finais text[] := ARRAY['autorizada', 'autorizado', 'cancelada', 'cancelado', 'denegada'];
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'sem_sessao');
  END IF;

  SELECT COALESCE(NULLIF(p.nome, ''), p.email, 'Outro usuário')
    INTO v_nome
    FROM public.profiles p
   WHERE p.id = v_uid;

  SELECT id, status, editando_por, editando_por_nome, editando_desde
    INTO v_nota
    FROM public.notas_fiscais
   WHERE id = p_nota_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'motivo', 'nao_encontrada');
  END IF;

  -- Nota finalizada é somente leitura: não precisa (nem deve) ficar bloqueada.
  IF lower(coalesce(v_nota.status, '')) = ANY (v_finais) THEN
    RETURN jsonb_build_object('ok', true, 'status', v_nota.status, 'somente_leitura', true);
  END IF;

  -- Outro operador com bloqueio ainda válido.
  IF v_nota.editando_por IS NOT NULL
     AND v_nota.editando_por <> v_uid
     AND v_nota.editando_desde IS NOT NULL
     AND v_nota.editando_desde > now() - v_ttl THEN
    RETURN jsonb_build_object(
      'ok', false,
      'motivo', 'bloqueada',
      'bloqueado_por', COALESCE(v_nota.editando_por_nome, 'Outro usuário'),
      'desde', v_nota.editando_desde,
      'status', v_nota.status
    );
  END IF;

  UPDATE public.notas_fiscais
     SET editando_por = v_uid,
         editando_por_nome = v_nome,
         editando_desde = now()
   WHERE id = p_nota_id;

  RETURN jsonb_build_object('ok', true, 'status', v_nota.status, 'nome', v_nome);
END;
$$;

-- ---------------------------------------------------------------------------
-- Libera o bloqueio (chamado ao sair da tela da nota).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nfe_liberar_edicao(p_nota_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.notas_fiscais
     SET editando_por = NULL,
         editando_por_nome = NULL,
         editando_desde = NULL
   WHERE id = p_nota_id
     AND editando_por = v_uid;
END;
$$;

-- ---------------------------------------------------------------------------
-- Trava no banco: ninguém grava rascunho de uma nota que está com outro
-- operador (bloqueio válido). Emissão/cancelamento (status final) continuam
-- liberados, assim como chamadas de serviço (auth.uid() nulo).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nfe_bloqueio_edicao_trigger()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  -- Só protege gravação de rascunho (edição de conteúdo).
  IF lower(coalesce(NEW.status, '')) <> 'rascunho' THEN
    RETURN NEW;
  END IF;

  IF OLD.editando_por IS NOT NULL
     AND OLD.editando_por <> v_uid
     AND OLD.editando_desde IS NOT NULL
     AND OLD.editando_desde > now() - interval '3 minutes' THEN
    RAISE EXCEPTION
      'Esta NF-e está sendo editada por % desde %. Aguarde a liberação ou peça para o outro operador sair da nota.',
      COALESCE(OLD.editando_por_nome, 'outro usuário'),
      to_char(OLD.editando_desde AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI')
      USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_nfe_bloqueio_edicao ON public.notas_fiscais;
CREATE TRIGGER trg_nfe_bloqueio_edicao
BEFORE UPDATE ON public.notas_fiscais
FOR EACH ROW
EXECUTE FUNCTION public.nfe_bloqueio_edicao_trigger();

-- ---------------------------------------------------------------------------
-- Ao autorizar/cancelar a nota, o bloqueio de edição é liberado na hora.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nfe_limpar_bloqueio_status_final()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF lower(coalesce(NEW.status, '')) IN ('autorizada', 'autorizado', 'cancelada', 'cancelado', 'denegada') THEN
    NEW.editando_por := NULL;
    NEW.editando_por_nome := NULL;
    NEW.editando_desde := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_nfe_limpar_bloqueio ON public.notas_fiscais;
CREATE TRIGGER trg_nfe_limpar_bloqueio
BEFORE UPDATE ON public.notas_fiscais
FOR EACH ROW
EXECUTE FUNCTION public.nfe_limpar_bloqueio_status_final();

-- ---------------------------------------------------------------------------
-- Mesma proteção para os itens da nota: se outro operador está com a nota
-- aberta, ninguém altera/inclui/exclui itens dela.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nfe_itens_bloqueio_edicao()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_uid     uuid := auth.uid();
  v_nota_id uuid;
  v_nota    record;
BEGIN
  IF v_uid IS NULL THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    v_nota_id := OLD.nota_fiscal_id;
  ELSE
    v_nota_id := NEW.nota_fiscal_id;
  END IF;

  SELECT editando_por, editando_por_nome, editando_desde
    INTO v_nota
    FROM public.notas_fiscais
   WHERE id = v_nota_id;

  IF v_nota.editando_por IS NOT NULL
     AND v_nota.editando_por <> v_uid
     AND v_nota.editando_desde IS NOT NULL
     AND v_nota.editando_desde > now() - interval '3 minutes' THEN
    RAISE EXCEPTION
      'Esta NF-e está sendo editada por %. Aguarde a liberação para alterar os itens.',
      COALESCE(v_nota.editando_por_nome, 'outro usuário')
      USING ERRCODE = 'P0001';
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_nfe_itens_bloqueio ON public.notas_fiscais_itens;
CREATE TRIGGER trg_nfe_itens_bloqueio
BEFORE INSERT OR UPDATE OR DELETE ON public.notas_fiscais_itens
FOR EACH ROW
EXECUTE FUNCTION public.nfe_itens_bloqueio_edicao();

GRANT EXECUTE ON FUNCTION public.nfe_bloquear_edicao(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.nfe_liberar_edicao(uuid) TO authenticated;
