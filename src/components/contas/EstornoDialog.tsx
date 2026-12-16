import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { totalDaBaixa, useEstornarBaixa, type BaixaEstorno, type TipoEstorno } from '@/hooks/useEstornos';

const formatBR = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const MOTIVOS_RAPIDOS = [
  'Pagamento lançado em duplicidade',
  'Valor pago incorreto',
  'Cheque devolvido / compensação não efetivada',
  'Baixa lançada no título errado',
  'Estorno solicitado pelo financeiro',
];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tipo: TipoEstorno;
  baixa: BaixaEstorno | null;
}

/**
 * Janela de estorno de um pagamento (contas a pagar) ou recebimento
 * (contas a receber). Exige motivo e data; a baixa original é preservada
 * no histórico e o título volta para aberto/parcial.
 */
export function EstornoDialog({ open, onOpenChange, tipo, baixa }: Props) {
  const { user, profile } = useAuth();
  const estornar = useEstornarBaixa();

  const [motivo, setMotivo] = useState('');
  const [dataEstorno, setDataEstorno] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    if (!open) return;
    setMotivo('');
    setDataEstorno(new Date().toISOString().slice(0, 10));
  }, [open, baixa?.id]);

  const valor = baixa ? totalDaBaixa(baixa) : 0;
  const pessoa = baixa?.conta?.fornecedor?.nome || baixa?.conta?.cliente?.nome || '-';
  const rotulo = tipo === 'pagar' ? 'pagamento' : 'recebimento';

  const handleConfirmar = async () => {
    if (!baixa) return;
    await estornar.mutateAsync({
      tipo,
      baixa,
      motivo,
      dataEstorno,
      usuarioId: user?.id ?? null,
      usuarioNome: profile?.nome || user?.email || null,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-full sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-amber-600" />
            Estornar {rotulo}
          </DialogTitle>
          <DialogDescription>
            O {rotulo} não é apagado: ele fica marcado como estornado no histórico e o título volta a
            ficar em aberto (ou parcial, se houver outras baixas).
          </DialogDescription>
        </DialogHeader>

        {baixa && (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/40 p-3 text-sm space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{pessoa}</span>
                <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">{formatBR(valor)}</Badge>
              </div>
              <div className="text-xs text-muted-foreground">
                Título {baixa.conta?.documento || '-'}
                {baixa.conta?.parcela ? ` (${baixa.conta.parcela})` : ''} · baixa de{' '}
                {baixa.data_pagamento ? format(parseISO(baixa.data_pagamento), 'dd/MM/yyyy') : '-'}
                {baixa.forma_pagamento ? ` · ${baixa.forma_pagamento}` : ''}
              </div>
              <div className="text-xs text-muted-foreground">
                Principal {formatBR(Number(baixa.valor_pago))} · Juros {formatBR(Number(baixa.juros))} · Multa{' '}
                {formatBR(Number(baixa.multa))} · Desconto {formatBR(Number(baixa.desconto))}
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                O valor de <strong>{formatBR(valor)}</strong> sai do total {tipo === 'pagar' ? 'pago' : 'recebido'} do
                título. Se o título estava quitado, ele volta para <strong>aberto</strong>.
              </span>
            </div>

            <div>
              <Label>Motivo do estorno *</Label>
              <Textarea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                rows={3}
                placeholder="Ex.: pagamento lançado em duplicidade, valor incorreto, cheque devolvido..."
                className="text-base"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {MOTIVOS_RAPIDOS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMotivo(m)}
                    className="rounded-full border px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Data do estorno *</Label>
              <Input
                type="date"
                className="h-11"
                value={dataEstorno}
                onChange={(e) => setDataEstorno(e.target.value)}
              />
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleConfirmar}
            disabled={estornar.isPending || motivo.trim().length < 5 || !dataEstorno}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            {estornar.isPending ? 'Estornando...' : 'Confirmar estorno'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
