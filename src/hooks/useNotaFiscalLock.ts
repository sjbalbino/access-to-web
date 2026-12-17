import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Bloqueio de edição concorrente da NF-e.
 *
 * Enquanto o formulário da nota está aberto, o usuário "segura" a nota no banco
 * (colunas editando_por / editando_por_nome / editando_desde). Outro operador
 * que abrir a mesma nota entra em modo somente leitura e vê quem está editando.
 *
 * - O bloqueio é renovado a cada 30s (heartbeat).
 * - Sem renovação por 3 minutos ele expira sozinho (tela fechada, internet caiu).
 * - Ao sair da tela, o bloqueio é liberado imediatamente.
 * - O status lido aqui é sempre o ATUAL do banco, o que também resolve o caso da
 *   tela desatualizada (nota já autorizada aparecendo como rascunho).
 */

const INTERVALO_RENOVACAO_MS = 30_000;

export interface NotaFiscalLockState {
  /** Status atual da nota no banco (fonte da verdade, ignora cache da lista). */
  statusAtual: string | null;
  /** Nome do operador que está com a nota aberta, quando não é o usuário atual. */
  bloqueadoPorNome: string | null;
  /** Data/hora em que o outro operador abriu a nota. */
  bloqueadoDesde: string | null;
  /** true quando o bloqueio é do próprio usuário. */
  bloqueadoPorMim: boolean;
  carregando: boolean;
  /** Reconsulta o banco imediatamente (botão "Verificar novamente"). */
  recarregar: () => Promise<void>;
}

const ESTADO_INICIAL: Omit<NotaFiscalLockState, "recarregar"> = {
  statusAtual: null,
  bloqueadoPorNome: null,
  bloqueadoDesde: null,
  bloqueadoPorMim: false,
  carregando: true,
};

export function useNotaFiscalLock(
  notaId: string | null | undefined,
  ativo: boolean,
): NotaFiscalLockState {
  const { user } = useAuth();
  const [estado, setEstado] = useState<Omit<NotaFiscalLockState, "recarregar">>(ESTADO_INICIAL);
  const executarRef = useRef<() => Promise<void>>(async () => {});

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!notaId || !ativo || !userId) {
      setEstado({ ...ESTADO_INICIAL, carregando: false });
      return;
    }

    let cancelado = false;

    const executar = async () => {
      const { data, error } = await supabase.rpc("nfe_bloquear_edicao", {
        p_nota_id: notaId,
      });

      if (cancelado) return;

      if (error) {
        console.error("Erro ao verificar bloqueio de edição da NF-e:", error);
        setEstado((prev) => ({ ...prev, carregando: false }));
        return;
      }

      const resultado = (data ?? {}) as Record<string, unknown>;
      const status = (resultado["status"] as string | null | undefined) ?? null;

      if (resultado["ok"]) {
        setEstado({
          statusAtual: status,
          bloqueadoPorNome: null,
          bloqueadoDesde: null,
          bloqueadoPorMim: true,
          carregando: false,
        });
        return;
      }

      if (resultado["motivo"] === "bloqueada") {
        setEstado({
          statusAtual: status,
          bloqueadoPorNome: (resultado["bloqueado_por"] as string | null) ?? "outro usuário",
          bloqueadoDesde: (resultado["desde"] as string | null) ?? null,
          bloqueadoPorMim: false,
          carregando: false,
        });
        return;
      }

      setEstado((prev) => ({ ...prev, carregando: false }));
    };

    executarRef.current = executar;
    void executar();

    const timer = window.setInterval(() => {
      void executar();
    }, INTERVALO_RENOVACAO_MS);

    return () => {
      cancelado = true;
      window.clearInterval(timer);
      // Libera a nota ao sair da tela (ignora erro: o bloqueio expira sozinho).
      void supabase
        .rpc("nfe_liberar_edicao", { p_nota_id: notaId })
        .then(() => undefined, () => undefined);
    };
  }, [notaId, ativo, userId]);

  const recarregar = useCallback(async () => {
    await executarRef.current();
  }, []);

  return { ...estado, recarregar };
}
