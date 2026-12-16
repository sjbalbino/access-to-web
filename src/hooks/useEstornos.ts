import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export type TipoEstorno = 'pagar' | 'receber';

export const TABELAS_BAIXAS: Record<TipoEstorno, string> = {
  pagar: 'contas_pagar_baixas',
  receber: 'contas_receber_baixas',
};

export interface PessoaDaBaixa {
  nome: string | null;
  nome_fantasia: string | null;
}

export interface ContaDaBaixa {
  id: string;
  documento: string | null;
  parcela: string | null;
  granja_id: string | null;
  valor_original: number;
  valor_pago: number;
  status: string | null;
  fornecedor?: PessoaDaBaixa | null;
  cliente?: PessoaDaBaixa | null;
}

export interface BaixaEstorno {
  id: string;
  conta_id: string;
  data_pagamento: string;
  valor_pago: number;
  juros: number;
  multa: number;
  desconto: number;
  forma_pagamento: string | null;
  conta_bancaria: string | null;
  documento: string | null;
  observacoes: string | null;
  numero_recibo?: string | null;
  estornada: boolean | null;
  estorno_motivo: string | null;
  estorno_data: string | null;
  estorno_usuario_nome: string | null;
  conta?: ContaDaBaixa | null;
}

export interface FiltrosEstorno {
  tipo: TipoEstorno;
  granjaId?: string;
  dataDe?: string;
  dataAte?: string;
  situacao?: 'todas' | 'ativas' | 'estornadas';
}

/** Total efetivamente movimentado por uma baixa (valor + juros + multa − desconto). */
export function totalDaBaixa(b: Pick<BaixaEstorno, 'valor_pago' | 'juros' | 'multa' | 'desconto'>): number {
  return (
    Number(b.valor_pago || 0) +
    Number(b.juros || 0) +
    Number(b.multa || 0) -
    Number(b.desconto || 0)
  );
}

function colunasBaixa(tipo: TipoEstorno): string {
  const pessoa =
    tipo === 'pagar'
      ? 'fornecedor:fornecedor_id(nome, nome_fantasia)'
      : 'cliente:cliente_id(nome, nome_fantasia)';
  const recibo = tipo === 'receber' ? ', numero_recibo' : '';
  return `id, conta_id, data_pagamento, valor_pago, juros, multa, desconto, forma_pagamento,
    conta_bancaria, documento, observacoes, estornada, estorno_motivo, estorno_data,
    estorno_usuario_nome${recibo},
    conta:conta_id(id, documento, parcela, granja_id, valor_original, valor_pago, status, ${pessoa})`;
}

/**
 * Lista as baixas (pagamentos ou recebimentos) com os dados do título,
 * incluindo as já estornadas — é a base da tela de Estornos.
 */
export function useBaixasEstorno(filtros: FiltrosEstorno) {
  return useQuery({
    queryKey: ['estornos_baixas', filtros],
    staleTime: 15_000,
    queryFn: async () => {
      let q = supabase
        .from(TABELAS_BAIXAS[filtros.tipo] as any)
        .select(colunasBaixa(filtros.tipo))
        .order('data_pagamento', { ascending: false });

      if (filtros.dataDe) q = q.gte('data_pagamento', filtros.dataDe);
      if (filtros.dataAte) q = q.lte('data_pagamento', filtros.dataAte);
      if (filtros.situacao === 'ativas') q = q.eq('estornada', false);
      if (filtros.situacao === 'estornadas') q = q.eq('estornada', true);

      const { data, error } = await q;
      if (error) throw error;
      const lista = (data || []) as unknown as BaixaEstorno[];
      // Filtro de granja no cliente: evita depender de inner join no PostgREST.
      if (!filtros.granjaId) return lista;
      return lista.filter((b) => b.conta?.granja_id === filtros.granjaId);
    },
  });
}

export interface EstornoInput {
  tipo: TipoEstorno;
  baixa: BaixaEstorno;
  motivo: string;
  dataEstorno: string;
  usuarioId?: string | null;
  usuarioNome?: string | null;
}

function invalidarTudo(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['estornos_baixas'] });
  qc.invalidateQueries({ queryKey: ['estornos_financeiros'] });
  qc.invalidateQueries({ queryKey: ['contas_pagar'] });
  qc.invalidateQueries({ queryKey: ['contas_receber'] });
  qc.invalidateQueries({ queryKey: ['contas_pagar_baixas'] });
  qc.invalidateQueries({ queryKey: ['contas_receber_baixas'] });
  qc.invalidateQueries({ queryKey: ['rateios_periodo'] });
}

/**
 * Estorna uma baixa: registra o histórico e marca a baixa como estornada.
 * O título volta a ficar em aberto/parcial automaticamente (trigger de recálculo).
 */
export function useEstornarBaixa() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: EstornoInput) => {
      const motivo = (input.motivo || '').trim();
      if (motivo.length < 5) throw new Error('Descreva o motivo do estorno (mínimo 5 caracteres).');
      if (!input.dataEstorno) throw new Error('Informe a data do estorno.');
      if (input.baixa.estornada) throw new Error('Esta baixa já está estornada.');

      const tabela = TABELAS_BAIXAS[input.tipo];
      const valor = totalDaBaixa(input.baixa);

      // 1) Histórico primeiro (se falhar, nada é alterado)
      const { data: log, error: errLog } = await supabase
        .from('estornos_financeiros' as any)
        .insert({
          tipo: input.tipo,
          baixa_id: input.baixa.id,
          conta_id: input.baixa.conta_id,
          granja_id: input.baixa.conta?.granja_id || null,
          valor_estornado: valor,
          data_estorno: input.dataEstorno,
          motivo,
          usuario_id: input.usuarioId || null,
          usuario_nome: input.usuarioNome || null,
        } as any)
        .select('id')
        .single();
      if (errLog) throw errLog;

      // 2) Marca a baixa como estornada (o trigger recalcula o título)
      const { error: errBaixa } = await supabase
        .from(tabela as any)
        .update({
          estornada: true,
          estorno_motivo: motivo,
          estorno_data: new Date().toISOString(),
          estorno_usuario: input.usuarioId || null,
          estorno_usuario_nome: input.usuarioNome || null,
        } as any)
        .eq('id', input.baixa.id);

      if (errBaixa) {
        // Desfaz o histórico para não deixar registro órfão
        await supabase.from('estornos_financeiros' as any).delete().eq('id', (log as any)?.id);
        throw errBaixa;
      }

      return valor;
    },
    onSuccess: (valor) => {
      invalidarTudo(qc);
      toast.success(
        `Estorno registrado (${valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}). O título voltou para aberto.`
      );
    },
    onError: (e: any) => toast.error('Erro ao estornar: ' + e.message),
  });
}

export interface ReverterEstornoInput {
  tipo: TipoEstorno;
  baixa: BaixaEstorno;
  usuarioId?: string | null;
  usuarioNome?: string | null;
}

/** Desfaz um estorno: a baixa volta a valer e o título é recalculado. */
export function useReverterEstorno() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReverterEstornoInput) => {
      if (!input.baixa.estornada) throw new Error('Esta baixa não está estornada.');
      const tabela = TABELAS_BAIXAS[input.tipo];

      const { error } = await supabase
        .from(tabela as any)
        .update({
          estornada: false,
          estorno_motivo: null,
          estorno_data: null,
          estorno_usuario: null,
          estorno_usuario_nome: null,
        } as any)
        .eq('id', input.baixa.id);
      if (error) throw error;

      await supabase
        .from('estornos_financeiros' as any)
        .update({
          revertido_em: new Date().toISOString(),
          revertido_por: input.usuarioId || null,
          revertido_por_nome: input.usuarioNome || null,
        } as any)
        .eq('baixa_id', input.baixa.id)
        .is('revertido_em', null);
    },
    onSuccess: () => {
      invalidarTudo(qc);
      toast.success('Estorno revertido: a baixa voltou a valer.');
    },
    onError: (e: any) => toast.error('Erro ao reverter estorno: ' + e.message),
  });
}
