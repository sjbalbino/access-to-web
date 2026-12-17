-- Impede que o status de uma NF-e autorizada/cancelada volte para "rascunho".
--
-- Contexto: o formulário da NF-e faz auto-save do rascunho (status = 'rascunho')
-- em vários momentos (troca de destinatário, troca de inscrição etc.). Quando a
-- nota já havia sido autorizada na SEFAZ, esse auto-save sobrescrevia o status e
-- a nota reaparecia como "Rascunho" na listagem, mesmo estando autorizada.
--
-- A regra abaixo é aplicada no banco, então vale para qualquer caminho de
-- gravação (tela, importação, edge functions).

CREATE OR REPLACE FUNCTION public.nfe_status_nao_regride()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  st_antigo text := lower(coalesce(OLD.status, ''));
  st_novo   text := lower(coalesce(NEW.status, ''));
  finais    text[] := ARRAY['autorizada', 'autorizado', 'cancelada', 'cancelado', 'denegada', 'processando'];
BEGIN
  -- Só bloqueia a volta para rascunho a partir de um status final.
  IF st_novo = 'rascunho' AND st_antigo = ANY (finais) THEN
    NEW.status := OLD.status;
  END IF;

  -- Nunca deixa "autorizada" virar "autorizado" (ou vice-versa) apagando dados
  -- fiscais já gravados: preserva chave/protocolo/datas quando existirem.
  IF lower(coalesce(NEW.status, '')) IN ('autorizada', 'autorizado') THEN
    NEW.chave_acesso     := COALESCE(NEW.chave_acesso, OLD.chave_acesso);
    NEW.protocolo        := COALESCE(NEW.protocolo, OLD.protocolo);
    NEW.data_autorizacao := COALESCE(NEW.data_autorizacao, OLD.data_autorizacao);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_nfe_status_nao_regride ON public.notas_fiscais;
CREATE TRIGGER trg_nfe_status_nao_regride
BEFORE UPDATE ON public.notas_fiscais
FOR EACH ROW
EXECUTE FUNCTION public.nfe_status_nao_regride();

-- Corrige notas que já foram autorizadas no provedor mas ficaram gravadas como
-- rascunho: quando existe chave de acesso e protocolo, o status correto é
-- "autorizada". (A consulta na SEFAZ pela tela também corrige caso a caso.)
UPDATE public.notas_fiscais
   SET status = 'autorizada'
 WHERE lower(coalesce(status, '')) = 'rascunho'
   AND chave_acesso IS NOT NULL
   AND length(regexp_replace(chave_acesso, '\D', '', 'g')) = 44
   AND protocolo IS NOT NULL;
