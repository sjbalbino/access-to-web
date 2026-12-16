import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { CurrencyInput } from '@/components/ui/currency-input';
import { Badge } from '@/components/ui/badge';
import { Check, X } from 'lucide-react';

const formatBR = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export interface ValoresBaixa {
  juros: string;
  multa: string;
  desconto: string;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  titulo: string;
  subtitulo?: string;
  /** Saldo em aberto do título — é o principal que será baixado (não editável). */
  saldo: number;
  valores: ValoresBaixa;
  /** Quando true (crédito no fornecedor) juros/multa/desconto ficam travados em zero. */
  bloquearAjustes?: boolean;
  onConfirm: (valores: ValoresBaixa) => void;
}

const num = (v: string) => parseFloat(v) || 0;

/**
 * Janela ampla para digitar os ajustes da baixa (juros, multa e desconto) sem o
 * aperto das colunas da tabela. O saldo é fixo e o total pago é recalculado em
 * tempo real: Saldo + Juros + Multa − Desconto.
 */
export function ValoresBaixaDialog({
  open,
  onOpenChange,
  titulo,
  subtitulo,
  saldo,
  valores,
  bloquearAjustes = false,
  onConfirm,
}: Props) {
  const [juros, setJuros] = useState(valores.juros);
  const [multa, setMulta] = useState(valores.multa);
  const [desconto, setDesconto] = useState(valores.desconto);

  useEffect(() => {
    if (!open) return;
    setJuros(valores.juros);
    setMulta(valores.multa);
    setDesconto(valores.desconto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, valores.juros, valores.multa, valores.desconto]);

  const ajustes = bloquearAjustes ? 0 : num(juros) + num(multa) - num(desconto);
  const total = saldo + ajustes;
  const saldoApos = saldo - total;

  const aplicar = () => {
    onConfirm({
      juros: bloquearAjustes ? '0' : juros,
      multa: bloquearAjustes ? '0' : multa,
      desconto: bloquearAjustes ? '0' : desconto,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            Valores da baixa
            <Badge variant="secondary">{titulo}</Badge>
          </DialogTitle>
          <DialogDescription>
            {subtitulo ? `${subtitulo} · ` : ''}Saldo em aberto: <strong>{formatBR(saldo)}</strong>
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Label className="text-sm">Saldo em aberto (principal a baixar)</Label>
            <div className="flex h-12 items-center rounded-md border bg-muted/40 px-3 text-lg font-semibold">
              {formatBR(saldo)}
            </div>
          </div>
          <div>
            <Label className="text-sm">Juros (R$)</Label>
            <CurrencyInput
              value={juros === '' ? null : Number(juros)}
              onChange={(v) => setJuros(v == null ? '0' : String(v))}
              disabled={bloquearAjustes}
              className="h-12 text-lg"
              autoFocus
            />
          </div>
          <div>
            <Label className="text-sm">Multa (R$)</Label>
            <CurrencyInput
              value={multa === '' ? null : Number(multa)}
              onChange={(v) => setMulta(v == null ? '0' : String(v))}
              disabled={bloquearAjustes}
              className="h-12 text-lg"
            />
          </div>
          <div>
            <Label className="text-sm">Desconto (R$)</Label>
            <CurrencyInput
              value={desconto === '' ? null : Number(desconto)}
              onChange={(v) => setDesconto(v == null ? '0' : String(v))}
              disabled={bloquearAjustes}
              className="h-12 text-lg"
            />
          </div>
          <div className="flex flex-col justify-end">
            <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Total a pagar</span>
                <strong className={total > 0 ? 'text-emerald-600' : 'text-destructive'}>{formatBR(total)}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Saldo após a baixa</span>
                <span className={saldoApos < 0 ? 'text-destructive' : ''}>{formatBR(saldoApos)}</span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Total a pagar = <strong>Saldo + Juros + Multa − Desconto</strong>. O saldo é o principal em aberto e não é
          alterado aqui; juros e multa aumentam o valor pago e o desconto reduz.
        </p>
        {bloquearAjustes && (
          <p className="text-xs text-muted-foreground">
            Forma de pagamento “Crédito no fornecedor”: juros, multa e desconto não são lançados.
          </p>
        )}
        {total <= 0 && (
          <p className="text-xs text-destructive">
            O total a pagar precisa ser maior que zero.
          </p>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            <X className="h-4 w-4 mr-2" /> Cancelar
          </Button>
          <Button onClick={aplicar} disabled={!(total > 0)}>
            <Check className="h-4 w-4 mr-2" /> Aplicar valores
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
