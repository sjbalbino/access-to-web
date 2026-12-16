import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ComboboxFilter } from '@/components/ui/combobox-filter';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, Printer, RotateCcw, Undo2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { gerarReciboPDF } from '@/lib/reciboPdf';
import { useAuth } from '@/contexts/AuthContext';
import { useContasBancarias } from '@/hooks/useContasBancarias';
import {
  useBaixasContaReceber,
  useCreateBaixaReceber,
  useDeleteBaixaReceber,
} from '@/hooks/useContasReceber';
import {
  useBaixasContaPagar,
  useCreateBaixaPagar,
  useDeleteBaixaPagar,
} from '@/hooks/useContasPagar';
import { confirmarExclusao } from '@/components/ui/confirm-dialog-provider';
import { CREDITO_FORNECEDOR, prepararBaixaPagar, usaCreditoFornecedor, validarValorBaixa } from '@/lib/baixaCreditoFornecedor';
import { EstornoDialog } from './EstornoDialog';
import { useReverterEstorno, type BaixaEstorno } from '@/hooks/useEstornos';
import { toast } from 'sonner';

const formatBR = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const FORMAS = ['dinheiro', 'pix', 'boleto', 'transferencia', 'cheque', 'cartao', 'outro'];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tipo: 'receber' | 'pagar';
  conta: {
    id: string;
    documento: string | null;
    parcela: string | null;
    valor_original: number;
    valor_pago: number;
    data_vencimento: string;
    entrada_nfe_id?: string | null;
  } | null;
}

export function BaixasDialog({ open, onOpenChange, tipo, conta }: Props) {
  const { canEdit, user, profile } = useAuth();
  const baixasRec = useBaixasContaReceber(tipo === 'receber' ? conta?.id ?? null : null);
  const baixasPag = useBaixasContaPagar(tipo === 'pagar' ? conta?.id ?? null : null);
  const createRec = useCreateBaixaReceber();
  const createPag = useCreateBaixaPagar();
  const deleteRec = useDeleteBaixaReceber();
  const deletePag = useDeleteBaixaPagar();

  const baixas = (tipo === 'receber' ? baixasRec.data : baixasPag.data) || [];
  const vinculadaEntrada = tipo === 'pagar' && !!conta?.entrada_nfe_id;
  // Baixas estornadas continuam no histórico, mas não entram no total pago.
  const totalPago = baixas
    .filter((b: any) => !b.estornada)
    .reduce((s, b: any) => s + Number(b.valor_pago) + Number(b.juros) + Number(b.multa) - Number(b.desconto), 0);
  const saldo = conta ? Number(conta.valor_original) - totalPago : 0;

  // Estorno de baixa (pagamento ou recebimento)
  const reverterEstorno = useReverterEstorno();
  const [openEstorno, setOpenEstorno] = useState(false);
  const [baixaEstorno, setBaixaEstorno] = useState<BaixaEstorno | null>(null);

  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().slice(0, 10));
  const [valorPago, setValorPago] = useState('');
  const [juros, setJuros] = useState('0');
  const [multa, setMulta] = useState('0');
  const [desconto, setDesconto] = useState('0');
  const [formaPagamento, setFormaPagamento] = useState<string | undefined>('pix');
  const creditoFornecedor = tipo === 'pagar' && usaCreditoFornecedor(formaPagamento);
  // Juros, multa e desconto ficam disponíveis em qualquer baixa em dinheiro
  // (inclusive nas parcelas de entrada de NF-e). Só a compensação por crédito
  // no fornecedor não movimenta valores, então os ajustes são desconsiderados.
  const semAjustes = creditoFornecedor;
  const totalBaixa = (parseFloat(valorPago) || 0) + (semAjustes ? 0 : (parseFloat(juros) || 0)) + (semAjustes ? 0 : (parseFloat(multa) || 0)) - (semAjustes ? 0 : (parseFloat(desconto) || 0));
  const [contaBancariaId, setContaBancariaId] = useState<string>('');
  const { data: contasBancarias = [] } = useContasBancarias({ ativo: true });
  const [documento, setDocumento] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [granjaIdConta, setGranjaIdConta] = useState<string | null>(null);

  // Busca granja_id da conta para definir conta bancária padrão
  useEffect(() => {
    if (!open || !conta) { setGranjaIdConta(null); return; }
    const table = tipo === 'receber' ? 'contas_receber' : 'contas_pagar';
    (async () => {
      const { data } = await supabase.from(table as any).select('granja_id').eq('id', conta.id).single();
      setGranjaIdConta((data as any)?.granja_id || null);
    })();
  }, [open, conta, tipo]);

  // Auto-seleciona conta bancária padrão da granja
  useEffect(() => {
    if (!granjaIdConta || contaBancariaId || creditoFornecedor) return;
    const padrao = contasBancarias.find((c: any) => c.granja_id === granjaIdConta && c.is_padrao_granja);
    if (padrao) setContaBancariaId(padrao.id);
  }, [granjaIdConta, contasBancarias, creditoFornecedor, contaBancariaId]);

  // Cada parcela começa com seu próprio saldo, sem reutilizar a baixa anterior.
  useEffect(() => {
    if (!open) return;
    setValorPago('');
    setJuros('0');
    setMulta('0');
    setDesconto('0');
    setFormaPagamento('pix');
    setContaBancariaId('');
    setDocumento('');
    setObservacoes('');
  }, [open, conta?.id]);

  // Ao abrir o modal com um saldo positivo, sugere o valor total para baixa
  useEffect(() => {
    if (open && saldo > 0 && valorPago === '') {
      setValorPago(saldo.toFixed(2));
    }
  }, [open, saldo, valorPago]);

  const [proximoRecibo, setProximoRecibo] = useState<string>('');

  // Buscar próximo nº de recibo ao abrir
  useEffect(() => {
    if (!open || tipo !== 'receber' || !conta) return;
    (async () => {
      // Descobrir tenant pela própria conta
      const { data: cr } = await supabase
        .from('contas_receber' as any)
        .select('tenant_id')
        .eq('id', conta.id)
        .single();
      const tenantId = (cr as any)?.tenant_id;
      if (!tenantId) return;
      const { data } = await supabase.rpc('proximo_numero_recibo' as any, { _tenant: tenantId });
      if (data) setProximoRecibo(String(data));
    })();
  }, [open, tipo, conta, baixasRec.data]);

  const resetForm = async () => {
    setValorPago('');
    setJuros('0');
    setMulta('0');
    setDesconto('0');
    setContaBancariaId('');
    setDocumento('');
    setObservacoes('');
  };

  const buildReciboData = async (baixa: any, numero: string) => {
    if (!conta) return null;
    const c: any = conta;
    // Buscar dados do emitente (granja) e pagador (cliente) e contrato
    const [granjaRes, clienteRes, contratoRes, inscPrincipalRes] = await Promise.all([
      c.granja_id
        ? supabase.from('granjas' as any).select('razao_social, logradouro, cidade, uf').eq('id', c.granja_id).single()
        : Promise.resolve({ data: null }),
      c.cliente_id
        ? supabase.from('clientes_fornecedores' as any).select('nome, nome_fantasia, cpf_cnpj').eq('id', c.cliente_id).single()
        : Promise.resolve({ data: null }),
      c.contrato_venda_id
        ? supabase.from('contratos_venda' as any).select('numero').eq('id', c.contrato_venda_id).single()
        : Promise.resolve({ data: null }),
      c.granja_id
        ? supabase
            .from('inscricoes_produtor' as any)
            .select('cpf_cnpj')
            .eq('granja_id', c.granja_id)
            .eq('is_emitente_principal', true)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);
    const granja: any = granjaRes.data || {};
    const cliente: any = clienteRes.data || {};
    const contrato: any = contratoRes.data || {};
    const inscPrincipal: any = inscPrincipalRes.data || {};
    const total = Number(baixa.valor_pago) + Number(baixa.juros) + Number(baixa.multa) - Number(baixa.desconto);
    return {
      numero,
      data_pagamento: baixa.data_pagamento,
      valor_total: total,
      valor_pago: Number(baixa.valor_pago),
      juros: Number(baixa.juros),
      multa: Number(baixa.multa),
      desconto: Number(baixa.desconto),
      forma_pagamento: baixa.forma_pagamento,
      documento: baixa.documento || c.documento,
      parcela: c.parcela,
      observacoes: baixa.observacoes,
      emitente: {
        razao_social: granja.razao_social,
        cnpj: inscPrincipal.cpf_cnpj,
        endereco: granja.logradouro,
        cidade: granja.cidade,
        uf: granja.uf,
      },
      pagador: {
        nome: cliente.nome_fantasia ? `${cliente.nome} (${cliente.nome_fantasia})` : cliente.nome,
        cpf_cnpj: cliente.cpf_cnpj,
      },
      contrato_numero: contrato.numero,
    };
  };

  const handleSalvarBaixa = async () => {
    if (!conta) return;
    const v = parseFloat(valorPago);
    if (!Number.isFinite(v) || v <= 0) { toast.error('Informe um valor positivo para a baixa.'); return; }
    if ((vinculadaEntrada || creditoFornecedor) && !validarValorBaixa(v, saldo)) {
      toast.error('O valor baixado não pode ultrapassar o saldo da parcela.');
      return;
    }
    if (!dataPagamento || (!creditoFornecedor && !contaBancariaId)) return;
    const numeroRecibo = tipo === 'receber' ? (proximoRecibo || null) : null;
    const cbSelecionada = contasBancarias.find((c: any) => c.id === contaBancariaId);
    const payload: any = {
      conta_id: conta.id,
      data_pagamento: dataPagamento,
      valor_pago: v,
      juros: semAjustes ? 0 : parseFloat(juros) || 0,
      multa: semAjustes ? 0 : parseFloat(multa) || 0,
      desconto: semAjustes ? 0 : parseFloat(desconto) || 0,
      forma_pagamento: formaPagamento || null,
      conta_bancaria_id: contaBancariaId || null,
      conta_bancaria: cbSelecionada ? cbSelecionada.nome : null,
      documento: documento || null,
      observacoes: observacoes || null,
      lancamento_financeiro_id: null,
    };
    if (tipo === 'receber') {
      payload.numero_recibo = numeroRecibo;
      await createRec.mutateAsync(payload);
      // Abrir PDF do recibo
      if (numeroRecibo) {
        const reciboData = await buildReciboData(payload, numeroRecibo);
        if (reciboData) gerarReciboPDF(reciboData);
      }
    } else {
      await createPag.mutateAsync(prepararBaixaPagar(payload, !!conta.entrada_nfe_id));
    }
    resetForm();
  };

  const handleReimprimir = async (b: any) => {
    if (!b.numero_recibo) return;
    const reciboData = await buildReciboData(b, b.numero_recibo);
    if (reciboData) gerarReciboPDF(reciboData);
  };

  const handleDelete = async (id: string) => {
    if (!conta) return;
    if (!(await confirmarExclusao('Excluir esta baixa?'))) return;
    if (tipo === 'receber') await deleteRec.mutateAsync({ id, conta_id: conta.id });
    else await deletePag.mutateAsync({ id, conta_id: conta.id });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-full lg:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Baixas — {tipo === 'receber' ? 'Conta a Receber' : 'Conta a Pagar'}
            {conta?.documento ? ` Doc. ${conta.documento}` : ''}
            {conta?.parcela ? ` (${conta.parcela})` : ''}
          </DialogTitle>
        </DialogHeader>

        {conta && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Valor original</div><div className="text-lg font-bold">{formatBR(Number(conta.valor_original))}</div></CardContent></Card>
              <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Total pago</div><div className="text-lg font-bold text-emerald-600">{formatBR(totalPago)}</div></CardContent></Card>
              <Card><CardContent className="pt-4"><div className="text-xs text-muted-foreground">Saldo restante</div><div className={`text-lg font-bold ${saldo > 0.01 ? 'text-amber-600' : 'text-muted-foreground'}`}>{formatBR(Math.max(0, saldo))}</div></CardContent></Card>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Baixas registradas</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    {tipo === 'receber' && <TableHead>Recibo</TableHead>}
                    <TableHead>Forma</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="text-right">Juros</TableHead>
                    <TableHead className="text-right">Multa</TableHead>
                    <TableHead className="text-right">Desc.</TableHead>
                    <TableHead>Doc.</TableHead>
                    <TableHead>Situação</TableHead>
                    <TableHead className="w-28"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {baixas.length === 0 && (
                    <TableRow><TableCell colSpan={9 + (tipo === 'receber' ? 1 : 0)} className="text-center text-muted-foreground py-4">Nenhuma baixa</TableCell></TableRow>
                  )}
                  {baixas.map((b: any) => (
                    <TableRow key={b.id} className={b.estornada ? 'bg-amber-50/60' : ''}>
                      <TableCell>{format(parseISO(b.data_pagamento), 'dd/MM/yyyy')}</TableCell>
                      {tipo === 'receber' && (
                        <TableCell className="font-mono text-xs">{b.numero_recibo || '-'}</TableCell>
                      )}
                      <TableCell>{usaCreditoFornecedor(b.forma_pagamento) ? 'Crédito no fornecedor' : b.forma_pagamento || '-'}</TableCell>
                      <TableCell className="text-right">{formatBR(Number(b.valor_pago))}</TableCell>
                      <TableCell className="text-right">{formatBR(Number(b.juros))}</TableCell>
                      <TableCell className="text-right">{formatBR(Number(b.multa))}</TableCell>
                      <TableCell className="text-right">{formatBR(Number(b.desconto))}</TableCell>
                      <TableCell>{b.documento || '-'}</TableCell>
                      <TableCell>
                        {b.estornada ? (
                          <div className="space-y-0.5">
                            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Estornada</Badge>
                            {b.estorno_motivo && (
                              <div className="max-w-[160px] truncate text-[11px] text-muted-foreground" title={b.estorno_motivo}>
                                {b.estorno_motivo}
                              </div>
                            )}
                          </div>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">Válida</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {tipo === 'receber' && b.numero_recibo && !b.estornada && (
                            <Button size="icon" variant="ghost" title="Imprimir recibo" onClick={() => handleReimprimir(b)}>
                              <Printer className="h-4 w-4" />
                            </Button>
                          )}
                          {canEdit && !b.estornada && (
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Estornar esta baixa"
                              onClick={() => { setBaixaEstorno(b as BaixaEstorno); setOpenEstorno(true); }}
                            >
                              <RotateCcw className="h-4 w-4 text-amber-600" />
                            </Button>
                          )}
                          {canEdit && b.estornada && (
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Reverter estorno"
                              disabled={reverterEstorno.isPending}
                              onClick={async () => {
                                const ok = await confirmarExclusao({
                                  title: 'Reverter estorno',
                                  description: 'A baixa voltará a valer e o título será recalculado. Deseja continuar?',
                                  confirmText: 'Reverter',
                                });
                                if (!ok) return;
                                await reverterEstorno.mutateAsync({
                                  tipo,
                                  baixa: b as BaixaEstorno,
                                  usuarioId: user?.id ?? null,
                                  usuarioNome: profile?.nome || user?.email || null,
                                });
                              }}
                            >
                              <Undo2 className="h-4 w-4 text-emerald-600" />
                            </Button>
                          )}
                          {canEdit && (
                            <Button size="icon" variant="ghost" title="Excluir baixa" onClick={() => handleDelete(b.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>


            {canEdit && saldo > 0.01 && (
              <div className="space-y-3 border-t pt-4">
                <h4 className="font-semibold text-sm flex items-center gap-3">
                  Nova baixa
                  {tipo === 'receber' && proximoRecibo && (
                    <span className="text-xs font-normal text-muted-foreground">
                      Próximo Recibo Nº <span className="font-mono font-semibold text-primary">{proximoRecibo}</span> (gerado automaticamente)
                    </span>
                  )}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <Label>Data pagamento</Label>
                    <Input type="date" className="h-11" value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} />
                  </div>
                  <div>
                    <Label>Valor *</Label>
                    <CurrencyInput
                      value={valorPago === '' ? null : Number(valorPago)}
                      onChange={(v) => setValorPago(v == null ? '' : String(v))}
                      className="h-11 text-base font-semibold"
                    />
                  </div>
                  {!semAjustes && <>
                  <div>
                    <Label>Juros (R$)</Label>
                    <CurrencyInput
                      value={juros === '' ? null : Number(juros)}
                      onChange={(v) => setJuros(v == null ? '0' : String(v))}
                      className="h-11 text-base"
                    />
                  </div>
                  <div>
                    <Label>Multa (R$)</Label>
                    <CurrencyInput
                      value={multa === '' ? null : Number(multa)}
                      onChange={(v) => setMulta(v == null ? '0' : String(v))}
                      className="h-11 text-base"
                    />
                  </div>
                  <div>
                    <Label>Desconto (R$)</Label>
                    <CurrencyInput
                      value={desconto === '' ? null : Number(desconto)}
                      onChange={(v) => setDesconto(v == null ? '0' : String(v))}
                      className="h-11 text-base"
                    />
                  </div>
                  </>}
                  <div className="col-span-2">
                    <Label>Forma de pagamento</Label>
                    <Select value={formaPagamento} onValueChange={(forma) => { setFormaPagamento(forma); if (usaCreditoFornecedor(forma)) setContaBancariaId(''); }}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {FORMAS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                        {tipo === 'pagar' && <SelectItem value={CREDITO_FORNECEDOR}>Crédito no fornecedor</SelectItem>}
                      </SelectContent>
                    </Select>
                  </div>
                  {!creditoFornecedor && <div>
                    <Label>Conta bancária *</Label>
                    <ComboboxFilter
                      value={contaBancariaId}
                      onValueChange={setContaBancariaId}
                      options={contasBancarias.map((c: any) => {
                        const bancoInfo = c.banco ? `${c.banco.codigo} - ${c.banco.nome}` : '';
                        const agenciaConta = [
                          c.agencia ? `Ag. ${c.agencia}${c.agencia_dv ? '-' + c.agencia_dv : ''}` : '',
                          c.conta ? `C/C ${c.conta}${c.conta_dv ? '-' + c.conta_dv : ''}` : ''
                        ].filter(Boolean).join(' | ');
                        
                        return {
                          value: c.id,
                          label: `${c.nome} ${agenciaConta ? `(${agenciaConta})` : ''}`,
                          sublabel: [
                            bancoInfo,
                            c.socio?.nome ? `Sócio: ${c.socio.nome}` : '',
                            c.titular ? `Titular: ${c.titular}` : ''
                          ].filter(Boolean).join(' | '),
                        };
                      })}
                      placeholder="Selecione a conta bancária"
                      allLabel="(nenhuma)"
                    />
                  </div>}
                  <div>
                    <Label>Documento/Comprovante</Label>
                    <Input value={documento} onChange={(e) => setDocumento(e.target.value)} />
                  </div>
                </div>
                <div>
                  <Label>Observações</Label>
                  <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={2} />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border bg-muted/40 px-3 py-2 text-xs">
                  <span className="text-muted-foreground">Valor: <strong className="text-foreground">{formatBR(parseFloat(valorPago) || 0)}</strong></span>
                  {!semAjustes && <>
                    <span className="text-muted-foreground">+ Juros: <strong className="text-foreground">{formatBR(parseFloat(juros) || 0)}</strong></span>
                    <span className="text-muted-foreground">+ Multa: <strong className="text-foreground">{formatBR(parseFloat(multa) || 0)}</strong></span>
                    <span className="text-muted-foreground">− Desconto: <strong className="text-foreground">{formatBR(parseFloat(desconto) || 0)}</strong></span>
                  </>}
                  <span className="text-muted-foreground">Total da baixa: <strong className="text-primary">{formatBR(totalBaixa)}</strong></span>
                  <span className="text-muted-foreground">Saldo após baixa: <strong className="text-foreground">{formatBR(Math.max(0, saldo - totalBaixa))}</strong></span>
                </div>
                <Button
                  onClick={handleSalvarBaixa}
                  disabled={!Number.isFinite(parseFloat(valorPago)) || parseFloat(valorPago) <= 0 || ((vinculadaEntrada || creditoFornecedor) && !validarValorBaixa(parseFloat(valorPago) || 0, saldo)) || !dataPagamento || (!creditoFornecedor && !contaBancariaId) || baixasRec.isFetching || baixasPag.isFetching || createRec.isPending || createPag.isPending}
                >
                  {createRec.isPending || createPag.isPending ? (
                    "Registrando..."
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" /> Registrar baixa
                    </>
                  )}
                </Button>
              </div>
            )}
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
        </DialogFooter>
      </DialogContent>

      <EstornoDialog
        open={openEstorno}
        onOpenChange={(v) => {
          setOpenEstorno(v);
          if (!v) setBaixaEstorno(null);
        }}
        tipo={tipo}
        baixa={
          baixaEstorno
            ? {
                ...baixaEstorno,
                conta: conta
                  ? {
                      id: conta.id,
                      documento: conta.documento,
                      parcela: conta.parcela,
                      granja_id: granjaIdConta,
                      valor_original: Number(conta.valor_original),
                      valor_pago: Number(conta.valor_pago),
                      status: null,
                    }
                  : null,
              }
            : null
        }
      />
    </Dialog>
  );
}
