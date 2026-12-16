import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { prepararBaixaPagar } from '@/lib/baixaCreditoFornecedor';

export interface ContaPagar {
  id: string;
  granja_id: string;
  tenant_id: string | null;
  fornecedor_id: string | null;
  entrada_nfe_id: string | null;
  compra_cereais_id: string | null;
  documento: string | null;
  parcela: string | null;
  data_emissao: string;
  data_vencimento: string;
  valor_original: number;
  valor_pago: number;
  juros: number;
  multa: number;
  desconto: number;
  status: 'aberto' | 'parcial' | 'pago' | 'cancelado';
  dre_conta_id: string | null;
  sub_centro_custo_id: string | null;
  safra_id: string | null;
  observacoes: string | null;
  codigo_legado: string | null;
  produto_id: string | null;
  created_at: string;
  updated_at: string;
}

export type ContaPagarInput = Partial<Omit<ContaPagar, 'id' | 'valor_pago' | 'status' | 'created_at' | 'updated_at' | 'tenant_id'>> & {
  granja_id: string;
  data_vencimento: string;
  valor_original: number;
  rateio_modo?: 'socio_unico' | 'rateio_granja' | 'manual';
  socio_produtor_id?: string | null;
};


interface Filtros {
  granjaId?: string;
  status?: string;
  fornecedorId?: string;
  entradaNfeId?: string;
  vencimentoDe?: string;
  vencimentoAte?: string;
  safraId?: string;
  busca?: string;
}

export function useContasPagar(filtros?: Filtros) {
  return useQuery({
    queryKey: ['contas_pagar', filtros],
    queryFn: async () => {
      let q = supabase
        .from('contas_pagar' as any)
        .select(`*,
          fornecedor:fornecedor_id(id, nome, nome_fantasia),
          entrada_nfe:entrada_nfe_id(id, numero_nfe, chave_acesso),
          dre_conta:dre_conta_id(codigo, descricao),
          sub_centro_custo:sub_centro_custo_id(codigo, descricao),
          safra:safra_id(nome)
        `)
        .order('data_vencimento', { ascending: true });
      if (filtros?.granjaId) q = q.eq('granja_id', filtros.granjaId);
      if (filtros?.status) q = q.eq('status', filtros.status);
      if (filtros?.fornecedorId) q = q.eq('fornecedor_id', filtros.fornecedorId);
      if (filtros?.entradaNfeId) q = q.eq('entrada_nfe_id', filtros.entradaNfeId);
      if (filtros?.vencimentoDe) q = q.gte('data_vencimento', filtros.vencimentoDe);
      if (filtros?.vencimentoAte) q = q.lte('data_vencimento', filtros.vencimentoAte);
      if (filtros?.safraId) q = q.eq('safra_id', filtros.safraId);
      if (filtros?.busca) q = q.ilike('documento', `%${filtros.busca}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data as unknown as any[];
    },
  });
}

/**
 * Consulta dedicada do CALENDÁRIO de contas a pagar.
 *
 * Diferenças em relação a `useContasPagar`:
 *  - traz SOMENTE títulos em aberto (aberto/parcial), então o volume é pequeno;
 *  - pagina em lotes de 1000 (limite padrão do Supabase), garantindo que
 *    vencimentos distantes (ex.: 15/12/2026) não sejam cortados da resposta;
 *  - não aplica filtro de granja por padrão (o calendário mostra todas as
 *    granjas e permite filtrar dentro dele).
 */
export interface FiltrosCalendarioPagar {
  granjaId?: string;
  fornecedorId?: string;
  busca?: string;
}

export function useContasPagarCalendario(filtros?: FiltrosCalendarioPagar) {
  return useQuery({
    // Prefixo 'contas_pagar' para que as invalidações já existentes
    // (criar/editar/baixar/excluir) também atualizem o calendário.
    queryKey: ['contas_pagar', 'calendario', filtros],
    staleTime: 30_000,
    queryFn: async () => {
      const PAGINA = 1000;
      const acumulado: any[] = [];
      for (let inicio = 0; inicio < 50000; inicio += PAGINA) {
        let q = supabase
          .from('contas_pagar' as any)
          .select(
            `id, granja_id, fornecedor_id, documento, parcela, data_emissao, data_vencimento,
             valor_original, valor_pago, status,
             fornecedor:fornecedor_id(id, nome, nome_fantasia)`
          )
          .in('status', ['aberto', 'parcial'])
          .order('data_vencimento', { ascending: true })
          .range(inicio, inicio + PAGINA - 1);
        if (filtros?.granjaId) q = q.eq('granja_id', filtros.granjaId);
        if (filtros?.fornecedorId) q = q.eq('fornecedor_id', filtros.fornecedorId);
        if (filtros?.busca) q = q.ilike('documento', `%${filtros.busca}%`);
        const { data, error } = await q;
        if (error) throw error;
        const lote = (data || []) as any[];
        acumulado.push(...lote);
        if (lote.length < PAGINA) break;
      }
      return acumulado;
    },
  });
}

// Garante que existe pelo menos uma baixa com data_pagamento preenchida
// antes de permitir status 'pago' ou 'parcial'.
async function assertBaixaComDataPagamento(contaId: string) {
  const { data, error } = await supabase
    .from('contas_pagar_baixas' as any)
    .select('id, data_pagamento, estornada')
    .eq('conta_id', contaId)
    .eq('estornada', false);
  if (error) throw error;
  const valida = (data || []).some((b: any) => !!b.data_pagamento);
  if (!valida) {
    throw new Error(
      'Não é possível marcar a conta como paga/parcial sem uma baixa correspondente com data de pagamento preenchida.'
    );
  }
}

export function useCreateContaPagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ContaPagarInput & { ja_pago?: boolean; data_pagamento?: string; forma_pagamento?: string | null; conta_bancaria_id?: string | null }) => {
      const { ja_pago, data_pagamento, forma_pagamento, conta_bancaria_id, ...header } = input as any;

      // Validação: ja_pago exige data_pagamento
      if (ja_pago && !data_pagamento) {
        throw new Error('Para marcar como já pago é obrigatório informar a data de pagamento.');
      }

      const { data, error } = await supabase
        .from('contas_pagar' as any)
        .insert({ ...header, valor_pago: 0, status: 'aberto' } as any)
        .select()
        .single();
      if (error) throw error;

      if (ja_pago) {
        const { error: errBaixa } = await supabase.from('contas_pagar_baixas' as any).insert({
          conta_id: (data as any).id,
          data_pagamento,
          valor_pago: Number((data as any).valor_original),
          juros: 0,
          multa: 0,
          desconto: 0,
          forma_pagamento: forma_pagamento || null,
          conta_bancaria: conta_bancaria_id || null,
          documento: (data as any).documento || null,
        } as any);
        if (errBaixa) throw errBaixa;
        // Trigger recalc_conta_pagar atualiza valor_pago/status
        await assertBaixaComDataPagamento((data as any).id);
      }

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contas_pagar'] });
      qc.invalidateQueries({ queryKey: ['contas_pagar_baixas'] });
      toast.success('Conta a pagar criada!');
    },
    onError: (e: any) => toast.error('Erro: ' + e.message),
  });
}

export function useUpdateContaPagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: Partial<ContaPagarInput> & { id: string; status?: string }) => {
      // Validação: bloqueia status pago/parcial sem baixa com data_pagamento
      if (input.status === 'pago' || input.status === 'parcial') {
        await assertBaixaComDataPagamento(id);
      }
      // Remove campos de baixa/tela que não são colunas do título
      const { ja_pago, data_pagamento, forma_pagamento, conta_bancaria_id, juros, multa, desconto, ...clean } = input as any;
      const { data, error } = await supabase.from('contas_pagar' as any).update(clean).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contas_pagar'] });
      toast.success('Conta atualizada!');
    },
    onError: (e: any) => toast.error('Erro: ' + e.message),
  });
}

export function useDeleteContaPagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // Verificar se existem baixas antes de excluir
      const { data: baixas, error: errorBaixas } = await supabase
        .from('contas_pagar_baixas' as any)
        .select('id')
        .eq('conta_id', id);

      if (errorBaixas) throw errorBaixas;
      if (baixas && baixas.length > 0) {
        throw new Error('Não é possível excluir uma conta que já possui baixas vinculadas. Exclua as baixas primeiro.');
      }

      const { error } = await supabase.from('contas_pagar' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contas_pagar'] });
      toast.success('Conta excluída!');
    },
    onError: (e: any) => toast.error('Erro: ' + e.message),
  });
}

export interface BaixaContaPagar {
  id: string;
  conta_id: string;
  data_pagamento: string;
  valor_pago: number;
  juros: number;
  multa: number;
  desconto: number;
  forma_pagamento: string | null;
  conta_bancaria: string | null;
  conta_bancaria_id?: string | null;
  documento: string | null;
  observacoes: string | null;
  lancamento_financeiro_id: string | null;
}

export function useBaixasContaPagar(contaId: string | null) {
  return useQuery({
    queryKey: ['contas_pagar_baixas', contaId],
    queryFn: async () => {
      if (!contaId) return [];
      const { data, error } = await supabase
        .from('contas_pagar_baixas' as any)
        .select('*')
        .eq('conta_id', contaId)
        .order('data_pagamento', { ascending: true });
      if (error) throw error;
      return data as unknown as BaixaContaPagar[];
    },
    enabled: !!contaId,
  });
}

export function useCreateBaixaPagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Omit<BaixaContaPagar, 'id'>) => {
      if (!input.data_pagamento) {
        throw new Error('Data de pagamento é obrigatória para registrar a baixa.');
      }
      if (!Number.isFinite(Number(input.valor_pago)) || Number(input.valor_pago) <= 0) {
        throw new Error('Valor pago deve ser maior que zero.');
      }
      const { data: conta, error: erroConta } = await supabase.from('contas_pagar').select('entrada_nfe_id').eq('id', input.conta_id).single();
      if (erroConta) throw erroConta;
      const payload = prepararBaixaPagar(input, !!conta.entrada_nfe_id);
      const { data, error } = await supabase.from('contas_pagar_baixas' as any).insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['contas_pagar_baixas', vars.conta_id] });
      qc.invalidateQueries({ queryKey: ['contas_pagar'] });
      toast.success('Baixa registrada!');
      qc.invalidateQueries({ queryKey: ['rateios_periodo'] });
    },
    onError: (e: any) => toast.error('Erro: ' + e.message),
  });
}

export function useDeleteBaixaPagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string; conta_id: string }) => {
      const { error } = await supabase.from('contas_pagar_baixas' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['contas_pagar_baixas', vars.conta_id] });
      qc.invalidateQueries({ queryKey: ['contas_pagar'] });
      toast.success('Baixa excluída!');
    },
    onError: (e: any) => toast.error('Erro: ' + e.message),
  });
}

export interface BaixaLoteItem {
  conta_id: string;
  valor_pago: number;
  juros: number;
  multa: number;
  desconto: number;
}

export interface BaixaLoteInput {
  itens: BaixaLoteItem[];
  data_pagamento: string;
  forma_pagamento?: string | null;
  conta_bancaria_id?: string | null;
  conta_bancaria?: string | null;
  documento?: string | null;
  observacoes?: string | null;
}

/**
 * Registra várias baixas de contas a pagar de uma só vez (usado pelo calendário
 * de vencimentos). Cada item pode ter valor/juros/multa/desconto próprios.
 */
export function useBaixarLotePagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: BaixaLoteInput) => {
      const itens = (input.itens || []).filter((i) => Number(i.valor_pago) > 0);
      if (itens.length === 0) throw new Error('Selecione ao menos uma conta com valor para baixar.');
      if (!input.data_pagamento) throw new Error('Informe a data de pagamento.');

      const ids = itens.map((i) => i.conta_id);
      const { data: contas, error: erroContas } = await supabase
        .from('contas_pagar' as any)
        .select('id, entrada_nfe_id')
        .in('id', ids);
      if (erroContas) throw erroContas;
      const mapaEntrada = new Map<string, boolean>(
        ((contas || []) as any[]).map((c) => [c.id, !!c.entrada_nfe_id])
      );

      const payloads = itens.map((i) =>
        prepararBaixaPagar(
          {
            conta_id: i.conta_id,
            data_pagamento: input.data_pagamento,
            valor_pago: Number(i.valor_pago),
            juros: Number(i.juros) || 0,
            multa: Number(i.multa) || 0,
            desconto: Number(i.desconto) || 0,
            forma_pagamento: input.forma_pagamento || null,
            conta_bancaria_id: input.conta_bancaria_id || null,
            conta_bancaria: input.conta_bancaria || null,
            documento: input.documento || null,
            observacoes: input.observacoes || null,
            lancamento_financeiro_id: null,
          },
          mapaEntrada.get(i.conta_id) || false
        )
      );

      const { error } = await supabase.from('contas_pagar_baixas' as any).insert(payloads as any);
      if (error) throw error;
      return payloads.length;
    },
    onSuccess: (qtd) => {
      qc.invalidateQueries({ queryKey: ['contas_pagar'] });
      qc.invalidateQueries({ queryKey: ['contas_pagar_baixas'] });
      qc.invalidateQueries({ queryKey: ['rateios_periodo'] });
      toast.success(`${qtd} baixa(s) registrada(s)!`);
    },
    onError: (e: any) => toast.error('Erro ao baixar: ' + e.message),
  });
}

export interface GerarParcelasInput {
  entrada_nfe_id?: string | null;
  compra_cereais_id?: string | null;
  granja_id: string;
  fornecedor_id?: string | null;
  documento?: string | null;
  valor_total: number;
  num_parcelas: number;
  primeiro_vencimento: string;
  intervalo_dias: number;
  ja_pago?: boolean;
  data_emissao?: string;
  dre_conta_id?: string | null;
  sub_centro_custo_id?: string | null;
  safra_id?: string | null;
  forma_pagamento?: string | null;
  conta_bancaria_id?: string | null;
  data_pagamento?: string;
}

export function useGerarParcelasPagar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: GerarParcelasInput) => {
      if (input.ja_pago && !input.data_pagamento) {
        throw new Error('Para gerar parcelas já pagas é obrigatório informar a data de pagamento.');
      }
      const filterField = input.entrada_nfe_id ? 'entrada_nfe_id' : 'compra_cereais_id';
      const filterValue = input.entrada_nfe_id || input.compra_cereais_id;
      if (filterValue) {
        const { data: existentes } = await supabase
          .from('contas_pagar' as any)
          .select('id, valor_pago')
          .eq(filterField, filterValue);
        const removiveis = (existentes || []).filter((c: any) => Number(c.valor_pago) === 0).map((c: any) => c.id);
        if (removiveis.length) {
          await supabase.from('contas_pagar' as any).delete().in('id', removiveis);
        }
      }

      const valorParcela = Math.round((input.valor_total / input.num_parcelas) * 100) / 100;
      const ultima = Math.round((input.valor_total - valorParcela * (input.num_parcelas - 1)) * 100) / 100;
      const base = new Date(input.primeiro_vencimento + 'T00:00:00');

      const parcelas = Array.from({ length: input.num_parcelas }).map((_, i) => {
        const d = new Date(base);
        d.setDate(d.getDate() + i * input.intervalo_dias);
        const valor = i === input.num_parcelas - 1 ? ultima : valorParcela;
        return {
          granja_id: input.granja_id,
          fornecedor_id: input.fornecedor_id || null,
          entrada_nfe_id: input.entrada_nfe_id || null,
          compra_cereais_id: input.compra_cereais_id || null,
          safra_id: input.safra_id || null,
          documento: input.documento || null,
          parcela: `${i + 1}/${input.num_parcelas}`,
          data_emissao: input.data_emissao || new Date().toISOString().slice(0, 10),
          data_vencimento: d.toISOString().slice(0, 10),
          valor_original: valor,
          valor_pago: 0,
          status: 'aberto',
          dre_conta_id: input.dre_conta_id || null,
          sub_centro_custo_id: input.sub_centro_custo_id || null,
        };
      });
      const { data: criadas, error } = await supabase
        .from('contas_pagar' as any)
        .insert(parcelas as any)
        .select('id, valor_original');
      if (error) throw error;

      // Se "já pago" → gera baixas com data_pagamento (trigger recalc atualiza status/valor_pago)
      if (input.ja_pago && criadas?.length) {
        const dataPagamento = input.data_pagamento || new Date().toISOString().slice(0, 10);
        const baixas = (criadas as any[]).map((c) => ({
          conta_id: c.id,
          data_pagamento: dataPagamento,
          valor_pago: Number(c.valor_original),
          juros: 0,
          multa: 0,
          desconto: 0,
          forma_pagamento: input.forma_pagamento || null,
          conta_bancaria: input.conta_bancaria_id || null,
          documento: input.documento || null,
        }));
        const { error: errBaixa } = await supabase
          .from('contas_pagar_baixas' as any)
          .insert(baixas as any);
        if (errBaixa) throw errBaixa;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contas_pagar'] });
      toast.success('Contas a pagar geradas!');
    },
    onError: (e: any) => toast.error('Erro ao gerar parcelas: ' + e.message),
  });
}
