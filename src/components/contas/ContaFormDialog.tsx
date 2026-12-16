import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGranjas } from '@/hooks/useGranjas';
import { useClientesFornecedores } from '@/hooks/useClientesFornecedores';
import { useDreContas } from '@/hooks/useDreContas';
import { useAllSubCentrosCusto } from '@/hooks/useSubCentrosCusto';
import { useProdutos } from '@/hooks/useProdutos';
import { useGruposProdutos } from '@/hooks/useGruposProdutos';
import { useSafras } from '@/hooks/useSafras';
import { AtribuicaoSocioSection, RateioModo, RateioManualItem } from './AtribuicaoSocioSection';
import { useSalvarRateioManual } from '@/hooks/useRateioSocios';
import { useContasBancarias } from '@/hooks/useContasBancarias';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Plus, Pencil } from 'lucide-react';
import { CadastroRapidoDialog, CadastroRapidoTipo } from './CadastroRapidoDialog';
import { ClienteFornecedorDialog } from '@/components/clientes-fornecedores/ClienteFornecedorDialog';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tipo: 'receber' | 'pagar';
  initial?: any;
  onSubmit: (data: any) => void | Promise<void>;
}

export function ContaFormDialog({ open, onOpenChange, tipo, initial, onSubmit }: Props) {
  const queryClient = useQueryClient();
  const { data: granjas } = useGranjas();
  const { data: clientes } = useClientesFornecedores();
  const { data: dreContas } = useDreContas();
  const { data: subCentros } = useAllSubCentrosCusto();
  const { data: safras } = useSafras();
  const { data: contasBancarias } = useContasBancarias({ ativo: true });
  const { data: produtos } = useProdutos();
  const { data: grupos } = useGruposProdutos();

  const DRAFT_KEY = `conta-form-draft-${tipo}`;

  const defaultForm = () => ({
    granja_id: '',
    [tipo === 'receber' ? 'cliente_id' : 'fornecedor_id']: undefined,
    documento: '',
    parcela: '',
    data_emissao: new Date().toISOString().slice(0, 10),
    data_vencimento: new Date().toISOString().slice(0, 10),
    data_pagamento: new Date().toISOString().slice(0, 10),
    valor_original: '',
    dre_conta_id: undefined,
    sub_centro_custo_id: undefined,
    safra_id: undefined,
    produto_id: undefined,
    observacoes: '',
    rateio_modo: 'rateio_granja' as RateioModo,
    socio_produtor_id: null as string | null,
    ja_pago: false,
    // Novos campos para pagamento imediato
    num_parcelas: 1,
    intervalo_dias: 30,
    juros: '0',
    multa: '0',
    desconto: '0',
    forma_pagamento: 'pix',
    conta_bancaria_id: '',
  });

  // Carrega rascunho do localStorage (apenas para novos cadastros)
  const loadDraft = (): { form: any; open: boolean } | null => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem(DRAFT_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.__draft) {
          return { form: { ...defaultForm(), ...parsed.form }, open: !!parsed.open };
        }
      }
    } catch {}
    return null;
  };

  const initialDraft = !initial ? loadDraft() : null;

  const [form, setForm] = useState<any>(initialDraft?.form || defaultForm());
  const [rateioManual, setRateioManual] = useState<RateioManualItem[]>([]);
  const salvarManual = useSalvarRateioManual();
  const [cadastro, setCadastro] = useState<{ tipo: CadastroRapidoTipo; field: string; id?: string } | null>(null);

  // Reabre o dialog automaticamente se havia rascunho em edição antes do refresh
  useEffect(() => {
    if (initialDraft?.open && !open && !initial) {
      onOpenChange(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        ...initial,
        valor_original: String(initial.valor_original ?? ''),
        rateio_modo: initial.rateio_modo || 'rateio_granja',
        socio_produtor_id: initial.socio_produtor_id || null,
        ja_pago: initial.status === 'pago',
      });
    } else {
      const principal = granjas?.find(g => g.is_principal) || granjas?.[0];
      // Se o form ainda contém dados de uma edição anterior (tem id), reinicia do zero
      setForm((f: any) => {
        const base = f?.id ? defaultForm() : f;
        return { ...base, granja_id: base.granja_id || principal?.id || '' };
      });
    }
    // Intencionalmente sem `granjas` nas deps para não resetar o form quando refetch ocorrer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial?.id]);

  // Persiste rascunho enquanto o usuário edita um novo lançamento
  useEffect(() => {
    if (!open || initial) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ __draft: true, open: true, form }));
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, open]);

  const clearDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
  };

  // Auto-preenche conta bancária padrão da granja selecionada
  // Re-dispara quando o usuário marca "Já pago" para garantir o preenchimento
  useEffect(() => {
    if (!form.granja_id) return;
    if (form.conta_bancaria_id) return;
    if (!contasBancarias || contasBancarias.length === 0) return;
    const padrao = contasBancarias.find((c: any) => c.granja_id === form.granja_id && c.is_padrao_granja && c.ativo);
    if (padrao) {
      setForm((f: any) => ({ ...f, conta_bancaria_id: padrao.id }));
    }
  }, [form.granja_id, form.ja_pago, contasBancarias]);


  const update = (k: string, v: any) => {
    setForm((f: any) => {
      const newForm = { ...f, [k]: v };

      // Cascata de datas: emissão → vencimento → pagamento
      if (k === 'data_emissao' && v) {
        if (!f.data_vencimento || f.data_vencimento === f.data_emissao) {
          newForm.data_vencimento = v;
        }
        if (!f.data_pagamento || f.data_pagamento === f.data_vencimento || f.data_pagamento === f.data_emissao) {
          newForm.data_pagamento = newForm.data_vencimento;
        }
      } else if (k === 'data_vencimento' && v) {
        if (!f.data_pagamento || f.data_pagamento === f.data_vencimento) {
          newForm.data_pagamento = v;
        }
      }

      // Lógica de vínculo automático
      if (k === 'produto_id' && v) {
        const produto = produtos?.find((p: any) => p.id === v);
        if (produto) {
          const grupo = grupos?.find((g: any) => g.id === produto.grupo_id);
          const subId = grupo?.conta_gerencial_id || produto.conta_gerencial_id;
          if (subId) {
            newForm.sub_centro_custo_id = subId;
          }
          const codigoDre = grupo?.codigo_dre;
          if (codigoDre) {
            const dre = dreContas?.find((d: any) => d.codigo === codigoDre);
            if (dre) newForm.dre_conta_id = dre.id;
          } else if (subId) {
            const sub = subCentros?.find((s: any) => s.id === subId);
            if (sub?.codigo_dre) {
              const dre = dreContas?.find((d: any) => d.codigo === sub.codigo_dre);
              if (dre) newForm.dre_conta_id = dre.id;
            }
          }
        }
      } else if (k === 'sub_centro_custo_id' && v) {
        const sub = subCentros?.find((s: any) => s.id === v);
        if (sub?.codigo_dre) {
          const dre = dreContas?.find((d: any) => d.codigo === sub.codigo_dre);
          if (dre) newForm.dre_conta_id = dre.id;
        }
      }
      
      return newForm;
    });
  };

  const lockedByOrigem = !!(initial && (initial.contrato_venda_id || initial.entrada_nfe_id || initial.compra_cereais_id));

  const handleSubmit = async () => {
    const valorOriginal = parseFloat(form.valor_original) || 0;
    const numParcelas = parseInt(form.num_parcelas) || 1;

    if (numParcelas > 1) {
      // Usar a lógica de geração de parcelas
      const config = {
        granja_id: form.granja_id,
        [tipo === 'receber' ? 'cliente_id' : 'fornecedor_id']: form[tipo === 'receber' ? 'cliente_id' : 'fornecedor_id'],
        valor_total: valorOriginal,
        num_parcelas: numParcelas,
        primeiro_vencimento: form.data_vencimento,
        intervalo_dias: parseInt(form.intervalo_dias) || 30,
        ja_pago: form.ja_pago,
        data_emissao: form.data_emissao,
        dre_conta_id: form.dre_conta_id,
        sub_centro_custo_id: form.sub_centro_custo_id,
        safra_id: form.safra_id,
        documento: form.documento,
      };

      // Nota: Idealmente chamaríamos o hook de gerar parcelas aqui, 
      // mas como o onSubmit vem de fora, vamos adaptar.
      // No caso de múltiplas parcelas, o onSubmit precisará lidar com isso 
      // ou faremos chamadas separadas. 
      // Para manter a simplicidade e consistência com o que o usuário pediu:
      // "ao incluir uma conta... tenha a opção de parcelar"
      
      // Se num_parcelas > 1, vamos delegar para uma função de lote se disponível, 
      // ou o pai precisará saber lidar. Atualmente os hooks useCreate suportam apenas 1.
      // Vou ajustar para que o onSubmit aceite o objeto de configuração de parcelas se num_parcelas > 1.
      await onSubmit({ ...config, _isBatch: true });
    } else {
      const payload = {
        ...form,
        valor_original: valorOriginal,
        valor_pago: form.ja_pago ? valorOriginal : 0,
        status: form.ja_pago ? 'pago' : 'aberto',
      };
      
      const {
        // campos da baixa (não existem na tabela do título)
        ja_pago, data_pagamento, num_parcelas, intervalo_dias, juros, multa, desconto, forma_pagamento, conta_bancaria_id,
        // remove relações embutidas e campos de leitura que não são colunas
        dre_conta, sub_centro_custo, granja, fornecedor, cliente, safra, produto, socio_produtor,
        entrada_nfe, contrato_venda, compra_cereais, baixas,
        tenant_id, created_at, updated_at, codigo_legado,
        ...restPayload
      } = payload;
      Object.keys(restPayload).forEach(k => { if (restPayload[k] === '') restPayload[k] = null; });
      
      const saved: any = await onSubmit(restPayload);

      // Baixa e rateio são independentes: executa em paralelo para reduzir espera
      const tarefas: Promise<unknown>[] = [];

      if (form.ja_pago && saved?.id) {
        const cbSelecionada = contasBancarias?.find((c: any) => c.id === form.conta_bancaria_id);
        const baixaPayload = {
          conta_id: saved.id,
          data_pagamento: form.data_pagamento || form.data_vencimento || form.data_emissao,
          valor_pago: valorOriginal,
          juros: parseFloat(form.juros) || 0,
          multa: parseFloat(form.multa) || 0,
          desconto: parseFloat(form.desconto) || 0,
          forma_pagamento: form.forma_pagamento,
          conta_bancaria_id: form.conta_bancaria_id || null,
          conta_bancaria: cbSelecionada ? cbSelecionada.nome : null,
          documento: form.documento || null,
        };
        const table = tipo === 'receber' ? 'contas_receber_baixas' : 'contas_pagar_baixas';
        tarefas.push(
          (async () => {
            const { error } = await supabase.from(table as any).insert(baixaPayload);
            if (error) throw error;
          })()
        );
      }

      if (payload.rateio_modo === 'manual' && saved?.id) {
        tarefas.push(
          salvarManual.mutateAsync({
            origem_tipo: tipo === 'receber' ? 'cr' : 'cp',
            origem_id: saved.id,
            itens: rateioManual.map((i) => ({
              socio_produtor_id: i.socio_produtor_id,
              percentual: i.percentual,
              valor: +((valorOriginal * i.percentual) / 100).toFixed(2),
            })),
          })
        );
      }

      if (tarefas.length) {
        await Promise.all(tarefas);
        // Baixa altera valor pago/status: atualiza a lista em segundo plano
        queryClient.invalidateQueries({ queryKey: [tipo === 'receber' ? 'contas_receber' : 'contas_pagar'] });
      }
    }
    clearDraft();
    setForm(defaultForm());
    onOpenChange(false);
  };


  const partyField = tipo === 'receber' ? 'cliente_id' : 'fornecedor_id';
  const partyLabel = tipo === 'receber' ? 'Cliente' : 'Fornecedor';

  const handleOpenChange = (v: boolean) => {
    if (!v) {
      // Fechamento manual → descarta rascunho e dados da edição
      if (!initial) clearDraft();
      setForm(defaultForm());
    }
    onOpenChange(v);
  };

  /** Rótulo com atalho: "+" cadastra quando vazio; lápis edita o selecionado. */
  const AtalhoLabel = ({ label, tipoCad, field }: { label: string; tipoCad: CadastroRapidoTipo; field: string }) => {
    const selecionado = form[field] as string | undefined;
    return (
      <div className="flex items-center justify-between gap-2">
        <Label>{label}</Label>
        <Button
          type="button" variant="ghost" size="sm" className="h-6 px-2 text-xs"
          aria-label={selecionado ? `Editar ${label}` : `Cadastrar ${label}`}
          onClick={() => setCadastro({ tipo: tipoCad, field, id: selecionado })}
        >
          {selecionado ? <><Pencil className="h-3 w-3 mr-1" />Editar</> : <><Plus className="h-3 w-3 mr-1" />Novo</>}
        </Button>
      </div>
    );
  };

  return (
    <>
    <Dialog open={open} onOpenChange={handleOpenChange}>

      <DialogContent className="w-[calc(100vw-2rem)] max-w-7xl max-h-[94dvh] flex flex-col gap-3 overflow-hidden">
        <DialogHeader>
          <DialogTitle>{initial?.id ? 'Editar' : 'Nova'} {tipo === 'receber' ? 'Conta a Receber' : 'Conta a Pagar'}</DialogTitle>
        </DialogHeader>

        <div className="min-h-0 overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 [&>div]:min-w-0">
          <div>
            <Label>Granja *</Label>
            <Select isSearchable value={form.granja_id || undefined} onValueChange={(v) => update('granja_id', v)} disabled={lockedByOrigem}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {granjas?.map(g => <SelectItem key={g.id} value={g.id}>{g.razao_social}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <AtalhoLabel label={partyLabel} tipoCad={tipo === 'receber' ? 'cliente' : 'fornecedor'} field={partyField} />
            <Select isSearchable value={form[partyField] || undefined} onValueChange={(v) => update(partyField, v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {clientes?.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}{c.nome_fantasia ? ` (${c.nome_fantasia})` : ''}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Documento</Label>
            <Input value={form.documento || ''} onChange={(e) => update('documento', e.target.value)} />
          </div>
          <div>
            <Label>Nº da parcela (ex.: 1/3)</Label>
            <Input
              value={form.parcela || ''}
              onChange={(e) => update('parcela', e.target.value)}
              placeholder="1/3"
              disabled={!initial?.id && parseInt(form.num_parcelas) > 1}
            />
            {!initial?.id && parseInt(form.num_parcelas) > 1 && (
              <p className="text-[11px] text-muted-foreground mt-1">
                Será preenchido automaticamente (1/{form.num_parcelas}, 2/{form.num_parcelas}, …)
              </p>
            )}
          </div>
          <div>
            <Label>Data emissão</Label>
            <Input type="date" value={form.data_emissao} onChange={(e) => update('data_emissao', e.target.value)} />
          </div>
          <div>
            <Label>Vencimento *</Label>
            <Input type="date" value={form.data_vencimento} onChange={(e) => update('data_vencimento', e.target.value)} />
          </div>
          <div>
            <Label>Valor original *</Label>
            <CurrencyInput
              value={form.valor_original === '' || form.valor_original == null ? null : Number(form.valor_original)}
              onChange={(v) => update('valor_original', v == null ? '' : String(v))}
              disabled={lockedByOrigem}
            />
          </div>
          <div>
            <Label>Safra</Label>
            <Select isSearchable value={form.safra_id || undefined} onValueChange={(v) => update('safra_id', v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {safras?.map(s => <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <AtalhoLabel label="Produto" tipoCad="produto" field="produto_id" />
            <Select isSearchable value={form.produto_id || undefined} onValueChange={(v) => update('produto_id', v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {produtos?.filter(p => p.ativo).map((p: any) => <SelectItem key={p.id} value={p.id}>{p.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <AtalhoLabel label="Sub-centro de custo" tipoCad="sub_centro" field="sub_centro_custo_id" />
            <Select isSearchable value={form.sub_centro_custo_id || undefined} onValueChange={(v) => update('sub_centro_custo_id', v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {subCentros?.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.codigo} - {s.descricao}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <AtalhoLabel label="Conta DRE" tipoCad="dre" field="dre_conta_id" />
            <Select isSearchable value={form.dre_conta_id || undefined} onValueChange={(v) => update('dre_conta_id', v)}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {dreContas?.map(d => <SelectItem key={d.id} value={d.id}>{d.codigo} - {d.descricao}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {!initial?.id && (
            <div className="sm:col-span-2 lg:col-start-1 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 border rounded-md bg-muted/30">
              <div className="sm:col-span-2 text-sm font-semibold">
                Gerar várias parcelas
                <p className="text-xs font-normal text-muted-foreground">
                  Cria N contas com vencimentos espaçados. O valor original será dividido e o nº da parcela preenchido como 1/N, 2/N, …
                </p>
              </div>
              <div>
                <Label>Parcelar em (vezes)</Label>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  value={form.num_parcelas}
                  onChange={(e) => update('num_parcelas', e.target.value)}
                />
              </div>
              <div>
                <Label>Intervalo entre parcelas (dias)</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.intervalo_dias}
                  onChange={(e) => update('intervalo_dias', e.target.value)}
                  disabled={parseInt(form.num_parcelas) <= 1}
                />
              </div>
            </div>
          )}

          <div className={cn("sm:col-span-2 flex items-center space-x-2 border rounded-md p-3 transition-colors", form.ja_pago ? "bg-accent border-primary/30" : "bg-muted/30")}>
            <input
              type="checkbox"
              id="ja_pago"
              checked={form.ja_pago}
              onChange={(e) => update('ja_pago', e.target.checked)}
              className="h-4 w-4 rounded border-input"
              disabled={lockedByOrigem}
            />
            <div className="grid gap-1.5 leading-none">
              <Label htmlFor="ja_pago" className="text-sm font-medium leading-none">
                Já {tipo === 'receber' ? 'recebido' : 'pago'}?
              </Label>
              <p className="text-xs text-muted-foreground">
                Define o status como "pago" e registra a baixa imediatamente.
              </p>
            </div>
          </div>

          {form.ja_pago && (
            <div className="sm:col-span-2 lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 p-3 border rounded-md bg-accent/50 border-border">
              <div className="sm:col-span-2 lg:col-span-6 font-semibold text-sm text-foreground border-b border-border pb-2">
                Informações da Baixa
              </div>
              <div>
                <Label>Data do Pagamento *</Label>
                <Input
                  type="date"
                  value={form.data_pagamento || ''}
                  onChange={(e) => update('data_pagamento', e.target.value)}
                />
              </div>
              <div>
                <Label>Juros (R$)</Label>
                <CurrencyInput
                  value={form.juros === '' || form.juros == null ? null : Number(form.juros)}
                  onChange={(v) => update('juros', v == null ? '0' : String(v))}
                  className="h-11 text-base"
                />
              </div>
              <div>
                <Label>Multa (R$)</Label>
                <CurrencyInput
                  value={form.multa === '' || form.multa == null ? null : Number(form.multa)}
                  onChange={(v) => update('multa', v == null ? '0' : String(v))}
                  className="h-11 text-base"
                />
              </div>
              <div>
                <Label>Desconto (R$)</Label>
                <CurrencyInput
                  value={form.desconto === '' || form.desconto == null ? null : Number(form.desconto)}
                  onChange={(v) => update('desconto', v == null ? '0' : String(v))}
                  className="h-11 text-base"
                />
              </div>
              <div>
                <Label>Forma de Pagto.</Label>
                <Select value={form.forma_pagamento} onValueChange={(v) => update('forma_pagamento', v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['dinheiro', 'pix', 'boleto', 'transferencia', 'cheque', 'cartao', 'outro'].map(f => (
                      <SelectItem key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2 lg:col-span-1">
                <Label>Conta Bancária (para conciliação)</Label>
                <Select value={form.conta_bancaria_id} onValueChange={(v) => update('conta_bancaria_id', v)}>
                  <SelectTrigger className="h-auto py-2">
                    <SelectValue placeholder="Selecione a conta..." />
                  </SelectTrigger>
                  <SelectContent>
                    {contasBancarias?.map((c: any) => {
                      const bancoInfo = c.banco ? `${c.banco.codigo} - ${c.banco.nome}` : '';
                      const agenciaConta = [
                        c.agencia ? `Ag. ${c.agencia}${c.agencia_dv ? '-' + c.agencia_dv : ''}` : '',
                        c.conta ? `C/C ${c.conta}${c.conta_dv ? '-' + c.conta_dv : ''}` : ''
                      ].filter(Boolean).join(' | ');
                      
                      return (
                        <SelectItem key={c.id} value={c.id} className="py-2">
                          <div className="flex flex-col items-start gap-0.5 text-left">
                            <span className="font-medium">{c.nome} {agenciaConta ? `(${agenciaConta})` : ''}</span>
                            <span className="text-[10px] text-muted-foreground uppercase leading-none">
                              {[
                                bancoInfo,
                                c.socio?.nome ? `Sócio: ${c.socio.nome}` : '',
                                c.titular ? `Titular: ${c.titular}` : ''
                              ].filter(Boolean).join(' | ')}
                            </span>
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
           <div className="sm:col-span-2">
            <Label>Observações</Label>
            <Textarea value={form.observacoes || ''} onChange={(e) => update('observacoes', e.target.value)} rows={2} />
          </div>
           <div className="sm:col-span-2">
            <AtribuicaoSocioSection
              granjaId={form.granja_id}
              valorTotal={parseFloat(form.valor_original) || 0}
              modo={form.rateio_modo}
              socioUnicoId={form.socio_produtor_id}
              rateioManual={rateioManual}
              onChange={(v) => {
                update('rateio_modo', v.modo);
                update('socio_produtor_id', v.socio_produtor_id);
                setRateioManual(v.manual);
              }}
            />
          </div>
        </div>


        <DialogFooter className="shrink-0 border-t border-border pt-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSubmit} disabled={!form.granja_id || !form.data_vencimento || !form.valor_original}>
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    {cadastro && (cadastro.tipo === 'fornecedor' || cadastro.tipo === 'cliente' ? (
      <ClienteFornecedorDialog
        open
        onOpenChange={(v) => { if (!v) setCadastro(null); }}
        registroId={cadastro.id}
        tipoInicial={cadastro.tipo}
        onSaved={(id) => update(cadastro.field, id)}
      />
    ) : (
      <CadastroRapidoDialog
        open={!!cadastro}
        onOpenChange={(v) => { if (!v) setCadastro(null); }}
        tipo={cadastro.tipo}
        registroId={cadastro.id}
        onSaved={(id) => update(cadastro.field, id)}
      />
    ))}
    </>
  );
}
