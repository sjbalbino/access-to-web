import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ComboboxFilter } from '@/components/ui/combobox-filter';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Pencil, CheckCheck, X, Check, Calculator } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useContasBancarias } from '@/hooks/useContasBancarias';
import { useBaixarLotePagar, useUpdateContaPagar } from '@/hooks/useContasPagar';
import { ContaFormDialog } from './ContaFormDialog';
import { ValoresBaixaDialog } from './ValoresBaixaDialog';
import { CREDITO_FORNECEDOR, usaCreditoFornecedor } from '@/lib/baixaCreditoFornecedor';
import { toast } from 'sonner';

const formatBR = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const FORMAS = ['pix', 'boleto', 'transferencia', 'dinheiro', 'cheque', 'cartao', 'outro'];

interface Linha {
  sel: boolean;
  valor: string;
  juros: string;
  multa: string;
  desconto: string;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  data: string | null;
  contas: any[];
}

export function DiaContasPagarDialog({ open, onOpenChange, data, contas }: Props) {
  const { data: contasBancarias = [] } = useContasBancarias({ ativo: true });
  const baixarLote = useBaixarLotePagar();
  const update = useUpdateContaPagar();

  const [linhas, setLinhas] = useState<Record<string, Linha>>({});
  const [dataPagamento, setDataPagamento] = useState(new Date().toISOString().slice(0, 10));
  const [formaPagamento, setFormaPagamento] = useState<string>('pix');
  const [contaBancariaId, setContaBancariaId] = useState<string>('');
  const [documento, setDocumento] = useState('');
  const [editando, setEditando] = useState<any>(null);
  const [openForm, setOpenForm] = useState(false);
  const [baixandoId, setBaixandoId] = useState<string | null>(null);
  // Conta aberta na janela ampla de digitação dos valores
  const [editandoValores, setEditandoValores] = useState<any>(null);

  const creditoFornecedor = usaCreditoFornecedor(formaPagamento);

  const saldoDe = (c: any) => Math.max(0, Number(c.valor_original) - Number(c.valor_pago));

  // Assinatura estável das contas do dia (ids) — reinicializa as linhas quando
  // o dia muda ou quando entram/saem títulos, sem apagar o que o usuário digitou
  // em uma simples revalidação em segundo plano.
  const assinatura = contas.map((c: any) => c.id).join('|');

  useEffect(() => {
    if (!open) return;
    const novo: Record<string, Linha> = {};
    contas.forEach((c: any) => {
      novo[c.id] = {
        sel: true,
        valor: saldoDe(c).toFixed(2),
        juros: '0',
        multa: '0',
        desconto: '0',
      };
    });
    setLinhas(novo);
    setDataPagamento(data || new Date().toISOString().slice(0, 10));
    setFormaPagamento('pix');
    setDocumento('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data, assinatura]);

  // Linha sempre disponível (mesmo antes do efeito rodar), para o dia abrir
  // com todas as contas listadas e prontas para baixar.
  const linhaDe = (c: any): Linha =>
    linhas[c.id] || { sel: true, valor: saldoDe(c).toFixed(2), juros: '0', multa: '0', desconto: '0' };

  // Conta bancária padrão da granja da primeira conta do dia
  useEffect(() => {
    if (!open || contaBancariaId || contasBancarias.length === 0) return;
    const granjaId = contas[0]?.granja_id;
    const padrao = contasBancarias.find((c: any) => c.granja_id === granjaId && c.is_padrao_granja)
      || contasBancarias.find((c: any) => c.is_padrao_granja);
    if (padrao) setContaBancariaId(padrao.id);
  }, [open, contas, contasBancarias, contaBancariaId]);

  const setLinha = (id: string, patch: Partial<Linha>) =>
    setLinhas((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } } as Record<string, Linha>));

  const totalDe = (l: Linha) =>
    (parseFloat(l.valor) || 0) + (parseFloat(l.juros) || 0) + (parseFloat(l.multa) || 0) - (parseFloat(l.desconto) || 0);

  const selecionadas = contas.filter((c: any) => linhaDe(c).sel);
  const totalSelecionado = selecionadas.reduce((s: number, c: any) => s + totalDe(linhaDe(c)), 0);
  const totalDia = contas.reduce((s: number, c: any) => s + saldoDe(c), 0);

  const todasMarcadas = contas.length > 0 && selecionadas.length === contas.length;

  const toggleTodas = () => {
    const marcar = !todasMarcadas;
    setLinhas((prev) => {
      const novo: Record<string, Linha> = { ...prev };
      contas.forEach((c: any) => {
        if (novo[c.id]) novo[c.id] = { ...novo[c.id], sel: marcar };
      });
      return novo;
    });
  };

  const handleBaixar = async () => {
    if (selecionadas.length === 0) {
      toast.error('Selecione ao menos uma conta para baixar.');
      return;
    }
    if (!dataPagamento) {
      toast.error('Informe a data de pagamento.');
      return;
    }
    if (!creditoFornecedor && !contaBancariaId) {
      toast.error('Selecione a conta bancária.');
      return;
    }
    const invalida = selecionadas.find((c: any) => {
      const l = linhaDe(c);
      const total = totalDe(l);
      return !(total > 0) || Math.round(total * 100) > Math.round(saldoDe(c) * 100);
    });
    if (invalida) {
      toast.error(`Confira os valores de "${invalida.fornecedor?.nome || invalida.documento || 'conta'}": o total não pode passar do saldo.`);
      return;
    }

    const cb = contasBancarias.find((c: any) => c.id === contaBancariaId);
    await baixarLote.mutateAsync({
      itens: selecionadas.map((c: any) => {
        const l = linhaDe(c);
        return {
          conta_id: c.id,
          valor_pago: parseFloat(l.valor) || 0,
          juros: creditoFornecedor ? 0 : parseFloat(l.juros) || 0,
          multa: creditoFornecedor ? 0 : parseFloat(l.multa) || 0,
          desconto: creditoFornecedor ? 0 : parseFloat(l.desconto) || 0,
        };
      }),
      data_pagamento: dataPagamento,
      forma_pagamento: formaPagamento,
      conta_bancaria_id: creditoFornecedor ? null : contaBancariaId || null,
      conta_bancaria: creditoFornecedor ? null : cb?.nome || null,
      documento: documento || null,
    });
    onOpenChange(false);
  };

  // Baixa individual: usa exatamente os valores digitados na linha da conta
  // (valor, juros, multa e desconto), sem depender da seleção em lote.
  const handleBaixarUma = async (c: any) => {
    const l = linhaDe(c);
    const saldo = saldoDe(c);
    const total = totalDe(l);
    if (!dataPagamento) {
      toast.error('Informe a data de pagamento.');
      return;
    }
    if (!creditoFornecedor && !contaBancariaId) {
      toast.error('Selecione a conta bancária.');
      return;
    }
    if (!(total > 0)) {
      toast.error('O total da baixa precisa ser maior que zero.');
      return;
    }
    if (Math.round(total * 100) > Math.round(saldo * 100)) {
      toast.error(`O total (valor + juros + multa − desconto) não pode passar do saldo de ${formatBR(saldo)}.`);
      return;
    }

    const cb = contasBancarias.find((b: any) => b.id === contaBancariaId);
    setBaixandoId(c.id);
    try {
      await baixarLote.mutateAsync({
        itens: [
          {
            conta_id: c.id,
            valor_pago: parseFloat(l.valor) || 0,
            juros: creditoFornecedor ? 0 : parseFloat(l.juros) || 0,
            multa: creditoFornecedor ? 0 : parseFloat(l.multa) || 0,
            desconto: creditoFornecedor ? 0 : parseFloat(l.desconto) || 0,
          },
        ],
        data_pagamento: dataPagamento,
        forma_pagamento: formaPagamento,
        conta_bancaria_id: creditoFornecedor ? null : contaBancariaId || null,
        conta_bancaria: creditoFornecedor ? null : cb?.nome || null,
        documento: documento || null,
      });
    } finally {
      setBaixandoId(null);
    }
  };

  const handleSalvarEdicao = async (dados: any) => {
    if (!editando?.id) return;
    await update.mutateAsync({ id: editando.id, ...(dados || {}) });
    setEditando(null);
  };

  const tituloData = data ? format(parseISO(data), 'dd/MM/yyyy') : '';

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[95vw] w-full xl:max-w-7xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              Contas a pagar de {tituloData}
              <Badge variant="secondary">{contas.length} título(s)</Badge>
              <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100">Total {formatBR(totalDia)}</Badge>
            </DialogTitle>
          </DialogHeader>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox checked={todasMarcadas} onCheckedChange={toggleTodas} aria-label="Marcar todas" />
                  </TableHead>
                  <TableHead className="min-w-[140px]">Fornecedor</TableHead>
                  <TableHead className="min-w-[90px]">Doc./Parc.</TableHead>
                  <TableHead className="text-right min-w-[110px]">Saldo</TableHead>
                  <TableHead className="min-w-[170px]">Valor a pagar</TableHead>
                  <TableHead className="min-w-[150px]">Juros</TableHead>
                  <TableHead className="min-w-[150px]">Multa</TableHead>
                  <TableHead className="min-w-[150px]">Desconto</TableHead>
                  <TableHead className="text-right min-w-[110px]">Total</TableHead>
                  <TableHead className="min-w-[190px] text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contas.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center py-6 text-muted-foreground">
                      Nenhuma conta em aberto neste dia.
                    </TableCell>
                  </TableRow>
                )}
                {contas.map((c: any) => {
                  const l = linhaDe(c);
                  const saldo = saldoDe(c);
                  const total = totalDe(l);
                  const excede = Math.round(total * 100) > Math.round(saldo * 100);
                  return (
                    <TableRow key={c.id} className={!l.sel ? 'opacity-50' : ''}>
                      <TableCell>
                        <Checkbox
                          checked={l.sel}
                          onCheckedChange={(v) => setLinha(c.id, { sel: !!v })}
                          aria-label="Selecionar conta"
                        />
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate">{c.fornecedor?.nome || '-'}</TableCell>
                      <TableCell className="text-xs">
                        {c.documento || '-'}{c.parcela ? ` (${c.parcela})` : ''}
                      </TableCell>
                      <TableCell className="text-right font-semibold">{formatBR(saldo)}</TableCell>
                      <TableCell>
                        <CurrencyInput
                          value={l.valor === '' ? null : Number(l.valor)}
                          onChange={(v) => setLinha(c.id, { valor: v == null ? '' : String(v) })}
                          disabled={!l.sel}
                          className="h-11 min-w-[150px] text-sm font-semibold"
                        />
                      </TableCell>
                      <TableCell>
                        <CurrencyInput
                          value={l.juros === '' ? null : Number(l.juros)}
                          onChange={(v) => setLinha(c.id, { juros: v == null ? '0' : String(v) })}
                          disabled={!l.sel || creditoFornecedor}
                          className="h-11 min-w-[130px] text-sm"
                        />
                      </TableCell>
                      <TableCell>
                        <CurrencyInput
                          value={l.multa === '' ? null : Number(l.multa)}
                          onChange={(v) => setLinha(c.id, { multa: v == null ? '0' : String(v) })}
                          disabled={!l.sel || creditoFornecedor}
                          className="h-11 min-w-[130px] text-sm"
                        />
                      </TableCell>
                      <TableCell>
                        <CurrencyInput
                          value={l.desconto === '' ? null : Number(l.desconto)}
                          onChange={(v) => setLinha(c.id, { desconto: v == null ? '0' : String(v) })}
                          disabled={!l.sel || creditoFornecedor}
                          className="h-11 min-w-[130px] text-sm"
                        />
                      </TableCell>
                      <TableCell className={`text-right font-semibold ${excede ? 'text-destructive' : 'text-emerald-600'}`}>
                        {formatBR(total)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Digitar valores em janela ampla"
                            onClick={() => setEditandoValores(c)}
                          >
                            <Calculator className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Editar conta"
                            onClick={() => { setEditando(c); setOpenForm(true); }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                            title="Baixar somente esta conta com os valores informados"
                            disabled={baixandoId === c.id || excede || !(total > 0)}
                            onClick={() => handleBaixarUma(c)}
                          >
                            <Check className="h-4 w-4" />
                            {baixandoId === c.id ? 'Baixando...' : 'Baixar'}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {contas.length > 0 && (
            <div className="space-y-3 border-t pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <Label>Data do pagamento</Label>
                  <Input type="date" value={dataPagamento} onChange={(e) => setDataPagamento(e.target.value)} />
                </div>
                <div>
                  <Label>Forma de pagamento</Label>
                  <Select
                    value={formaPagamento}
                    onValueChange={(v) => { setFormaPagamento(v); if (usaCreditoFornecedor(v)) setContaBancariaId(''); }}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {FORMAS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                      <SelectItem value={CREDITO_FORNECEDOR}>Crédito no fornecedor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {!creditoFornecedor && (
                  <div>
                    <Label>Conta bancária *</Label>
                    <ComboboxFilter
                      value={contaBancariaId}
                      onValueChange={setContaBancariaId}
                      options={contasBancarias.map((c: any) => ({
                        value: c.id,
                        label: c.nome,
                        sublabel: c.banco ? `${c.banco.codigo} - ${c.banco.nome}` : undefined,
                      }))}
                      placeholder="Selecione a conta bancária"
                      allLabel="(nenhuma)"
                    />
                  </div>
                )}
                <div>
                  <Label>Documento/Comprovante</Label>
                  <Input value={documento} onChange={(e) => setDocumento(e.target.value)} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                <span className="text-muted-foreground">
                  {selecionadas.length} de {contas.length} selecionada(s)
                </span>
                <span className="text-muted-foreground">
                  Total a baixar: <strong className="text-primary">{formatBR(totalSelecionado)}</strong>
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Use o botão <strong>Baixar</strong> na linha para quitar uma conta sozinha (com os juros, multa e desconto
                informados nela) ou deixe as contas marcadas e use <strong>Baixar N conta(s)</strong> para quitar todas de uma vez.
                Prefere digitar com calma? Clique no ícone de <strong>calculadora</strong> da linha para abrir a janela ampla
                de valores (valor a pagar, juros, multa e desconto).
              </p>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4 mr-2" /> Fechar
            </Button>
            <Button
              onClick={handleBaixar}
              disabled={baixarLote.isPending || selecionadas.length === 0}
            >
              <CheckCheck className="h-4 w-4 mr-2" />
              {baixarLote.isPending ? 'Baixando...' : `Baixar ${selecionadas.length} conta(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ContaFormDialog
        open={openForm}
        onOpenChange={(v) => { setOpenForm(v); if (!v) setEditando(null); }}
        tipo="pagar"
        initial={editando}
        onSubmit={handleSalvarEdicao}
      />

      {editandoValores && (
        <ValoresBaixaDialog
          open={!!editandoValores}
          onOpenChange={(v) => { if (!v) setEditandoValores(null); }}
          titulo={editandoValores.fornecedor?.nome || editandoValores.documento || 'Conta a pagar'}
          subtitulo={[editandoValores.documento, editandoValores.parcela ? `parcela ${editandoValores.parcela}` : null]
            .filter(Boolean)
            .join(' · ')}
          saldo={saldoDe(editandoValores)}
          valores={linhaDe(editandoValores)}
          bloquearAjustes={creditoFornecedor}
          onConfirm={(v) => setLinha(editandoValores.id, v)}
        />
      )}
    </>
  );
}
