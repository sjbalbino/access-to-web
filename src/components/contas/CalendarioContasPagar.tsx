import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { DiaContasPagarDialog } from './DiaContasPagarDialog';

const formatBR = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

interface Props {
  contas: any[];
  isLoading?: boolean;
}

export function CalendarioContasPagar({ contas, isLoading }: Props) {
  const [mesRef, setMesRef] = useState<Date>(() => startOfMonth(new Date()));
  const [diaSel, setDiaSel] = useState<string | null>(null);
  const [openDia, setOpenDia] = useState(false);

  const hojeStr = new Date().toISOString().slice(0, 10);

  // Agrupa as contas em aberto por data de vencimento
  const porDia = useMemo(() => {
    const mapa: Record<string, any[]> = {};
    (contas || []).forEach((c: any) => {
      if (!c?.data_vencimento) return;
      if (c.status === 'pago' || c.status === 'cancelado') return;
      const saldo = Number(c.valor_original) - Number(c.valor_pago);
      if (saldo <= 0.009) return;
      const chave = String(c.data_vencimento).slice(0, 10);
      if (!mapa[chave]) mapa[chave] = [];
      mapa[chave].push(c);
    });
    return mapa;
  }, [contas]);

  const dias = useMemo(() => {
    const inicio = startOfWeek(startOfMonth(mesRef), { weekStartsOn: 0 });
    const fim = endOfWeek(endOfMonth(mesRef), { weekStartsOn: 0 });
    return eachDayOfInterval({ start: inicio, end: fim });
  }, [mesRef]);

  const totalDoDia = (chave: string) =>
    (porDia[chave] || []).reduce(
      (s: number, c: any) => s + Math.max(0, Number(c.valor_original) - Number(c.valor_pago)),
      0
    );

  const resumoMes = useMemo(() => {
    let total = 0;
    let qtd = 0;
    let vencido = 0;
    Object.entries(porDia).forEach(([chave, lista]) => {
      const d = parseISO(chave);
      if (!isSameMonth(d, mesRef)) return;
      lista.forEach((c: any) => {
        const saldo = Math.max(0, Number(c.valor_original) - Number(c.valor_pago));
        total += saldo;
        qtd += 1;
        if (chave < hojeStr) vencido += saldo;
      });
    });
    return { total, qtd, vencido };
  }, [porDia, mesRef, hojeStr]);

  const abrirDia = (chave: string) => {
    if (!porDia[chave]?.length) return;
    setDiaSel(chave);
    setOpenDia(true);
  };

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Button size="icon" variant="outline" onClick={() => setMesRef((m) => addMonths(m, -1))} title="Mês anterior">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-[170px] text-center">
              <div className="font-semibold capitalize">{format(mesRef, 'MMMM yyyy', { locale: ptBR })}</div>
              <div className="text-xs text-muted-foreground">{resumoMes.qtd} título(s) em aberto</div>
            </div>
            <Button size="icon" variant="outline" onClick={() => setMesRef((m) => addMonths(m, 1))} title="Próximo mês">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setMesRef(startOfMonth(new Date()))}>
              <CalendarDays className="h-4 w-4 mr-1" /> Hoje
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100">Total do mês {formatBR(resumoMes.total)}</Badge>
            {resumoMes.vencido > 0 && (
              <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/10">
                Vencido {formatBR(resumoMes.vencido)}
              </Badge>
            )}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {SEMANA.map((d) => (
            <div key={d} className="text-center text-[11px] font-semibold uppercase text-muted-foreground py-1">
              {d}
            </div>
          ))}
        </div>

        {isLoading ? (
          <div className="h-72 flex items-center justify-center text-sm text-muted-foreground">Carregando...</div>
        ) : (
          <div className="grid grid-cols-7 gap-1">
            {dias.map((dia) => {
              const chave = format(dia, 'yyyy-MM-dd');
              const lista = porDia[chave] || [];
              const total = totalDoDia(chave);
              const doMes = isSameMonth(dia, mesRef);
              const vencido = chave < hojeStr && lista.length > 0;
              return (
                <button
                  key={chave}
                  type="button"
                  onClick={() => abrirDia(chave)}
                  disabled={lista.length === 0}
                  className={cn(
                    'relative min-h-[74px] rounded-lg border p-1.5 text-left transition-all',
                    doMes ? 'bg-card' : 'bg-muted/30 text-muted-foreground',
                    lista.length > 0
                      ? 'cursor-pointer hover:border-primary hover:shadow-sm'
                      : 'cursor-default',
                    vencido && 'border-destructive/40 bg-destructive/5',
                    isToday(dia) && 'ring-2 ring-primary/60'
                  )}
                >
                  <div className="flex items-start justify-between">
                    <span className={cn('text-xs font-semibold', isToday(dia) && 'text-primary')}>
                      {format(dia, 'd')}
                    </span>
                    {lista.length > 0 && (
                      <span
                        className={cn(
                          'rounded-full px-1.5 text-[10px] font-bold',
                          vencido ? 'bg-destructive text-destructive-foreground' : 'bg-primary/15 text-primary'
                        )}
                      >
                        {lista.length}
                      </span>
                    )}
                  </div>
                  {lista.length > 0 && (
                    <div className="mt-1 space-y-0.5">
                      <div className={cn('text-[11px] font-semibold leading-tight', vencido ? 'text-destructive' : 'text-foreground')}>
                        {formatBR(total)}
                      </div>
                      <div className="truncate text-[10px] text-muted-foreground">
                        {lista[0]?.fornecedor?.nome || lista[0]?.documento || 'Conta'}
                        {lista.length > 1 ? ` +${lista.length - 1}` : ''}
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-primary/20 border border-primary/40" /> Com vencimento</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-destructive/20 border border-destructive/40" /> Vencido</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm ring-2 ring-primary/60" /> Hoje</span>
          <span>Clique em um dia para detalhar e baixar as contas.</span>
        </div>
      </CardContent>

      <DiaContasPagarDialog
        open={openDia}
        onOpenChange={setOpenDia}
        data={diaSel}
        contas={diaSel ? porDia[diaSel] || [] : []}
      />
    </Card>
  );
}
