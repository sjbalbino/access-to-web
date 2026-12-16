import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ChevronLeft, ChevronRight, CalendarDays, CalendarCheck, Search } from 'lucide-react';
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

/**
 * Normaliza a data de vencimento para a chave 'yyyy-MM-dd'.
 * Aceita 'yyyy-MM-dd', 'dd/MM/yyyy', timestamp ISO com hora/timezone e Date.
 * O calendário é SEMPRE montado pela DATA DE VENCIMENTO.
 */
function chaveVencimento(valor: unknown): string | null {
  if (!valor) return null;
  if (valor instanceof Date) return isNaN(valor.getTime()) ? null : format(valor, 'yyyy-MM-dd');
  const texto = String(valor).trim();
  // 'yyyy-MM-dd' ou 'yyyy-MM-ddTHH:mm:ss...' -> usa direto a parte da data
  const iso = texto.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  // 'dd/MM/yyyy' (formato que às vezes vem de importações/legado)
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const d = parseISO(texto);
  return isNaN(d.getTime()) ? null : format(d, 'yyyy-MM-dd');
}

const saldoDe = (c: any) => Math.max(0, Number(c?.valor_original || 0) - Number(c?.valor_pago || 0));

const nomeConta = (c: any) =>
  c?.fornecedor?.nome || c?.fornecedor?.nome_fantasia || c?.documento || 'Conta';

interface Props {
  contas: any[];
  isLoading?: boolean;
}

export function CalendarioContasPagar({ contas, isLoading }: Props) {
  const [mesRef, setMesRef] = useState<Date>(() => startOfMonth(new Date()));
  const [diaSel, setDiaSel] = useState<string | null>(null);
  const [openDia, setOpenDia] = useState(false);
  const [buscaDia, setBuscaDia] = useState('');

  const hojeStr = format(new Date(), 'yyyy-MM-dd');

  // Agrupa as contas em aberto pela DATA DE VENCIMENTO
  const porDia = useMemo(() => {
    const mapa: Record<string, any[]> = {};
    (contas || []).forEach((c: any) => {
      if (c?.status === 'pago' || c?.status === 'cancelado') return;
      if (saldoDe(c) <= 0.009) return;
      const chave = chaveVencimento(c?.data_vencimento);
      if (!chave) return;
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

  const totalDoDia = (chave: string) => (porDia[chave] || []).reduce((s: number, c: any) => s + saldoDe(c), 0);

  const resumoMes = useMemo(() => {
    let total = 0;
    let qtd = 0;
    let vencido = 0;
    let aVencer = 0;
    Object.entries(porDia).forEach(([chave, lista]) => {
      if (!isSameMonth(parseISO(chave), mesRef)) return;
      lista.forEach((c: any) => {
        const saldo = saldoDe(c);
        total += saldo;
        qtd += 1;
        if (chave < hojeStr) vencido += saldo;
        else aVencer += saldo;
      });
    });
    return { total, qtd, vencido, aVencer };
  }, [porDia, mesRef, hojeStr]);

  // Total do período exibido na grade (inclui os dias das bordas do mês)
  const totalGrade = useMemo(
    () => dias.reduce((s, d) => s + totalDoDia(format(d, 'yyyy-MM-dd')), 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dias, porDia]
  );

  // Lista "Totais por dia" do mês de referência
  const diasComContas = useMemo(() => {
    return Object.keys(porDia)
      .filter((chave) => isSameMonth(parseISO(chave), mesRef))
      .sort()
      .map((chave) => ({
        chave,
        contas: porDia[chave],
        total: totalDoDia(chave),
        vencido: chave < hojeStr,
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [porDia, mesRef, hojeStr]);

  const abrirDia = (chave: string) => {
    setDiaSel(chave);
    setOpenDia(true);
  };

  // Busca por dia: aceita 15/12/2026, 15-12-2026, 2026-12-15 ou só o dia (ex.: 15)
  const irParaDia = () => {
    const t = buscaDia.trim();
    if (!t) return;
    let chave: string | null = null;
    const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const br = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    const soDia = t.match(/^(\d{1,2})$/);
    if (iso) chave = `${iso[1]}-${iso[2]}-${iso[3]}`;
    else if (br) chave = `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}`;
    else if (soDia) chave = `${format(mesRef, 'yyyy-MM')}-${soDia[1].padStart(2, '0')}`;
    if (!chave) return;
    const d = parseISO(chave);
    if (isNaN(d.getTime())) return;
    setMesRef(startOfMonth(d));
    abrirDia(chave);
  };

  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="icon" variant="outline" onClick={() => setMesRef((m) => addMonths(m, -1))} title="Mês anterior">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-[190px] text-center">
              <div className="font-semibold capitalize">{format(mesRef, 'MMMM yyyy', { locale: ptBR })}</div>
              <div className="text-xs text-muted-foreground">
                {resumoMes.qtd} título(s) em aberto · por vencimento
              </div>
            </div>
            <Button size="icon" variant="outline" onClick={() => setMesRef((m) => addMonths(m, 1))} title="Próximo mês">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setMesRef(startOfMonth(new Date()))}>
              <CalendarDays className="h-4 w-4 mr-1" /> Hoje
            </Button>
            <div className="flex items-center gap-1">
              <Input
                value={buscaDia}
                onChange={(e) => setBuscaDia(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') irParaDia(); }}
                placeholder="Ir para 15/12/2026"
                className="h-9 w-[150px]"
              />
              <Button size="icon" variant="outline" onClick={irParaDia} title="Abrir o dia">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100">
              Total do mês {formatBR(resumoMes.total)}
            </Badge>
            {resumoMes.vencido > 0 && (
              <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/10">
                Vencido {formatBR(resumoMes.vencido)}
              </Badge>
            )}
            {resumoMes.aVencer > 0 && (
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                A vencer {formatBR(resumoMes.aVencer)}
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
                  title={
                    lista.length > 0
                      ? `${lista.length} título(s) · ${formatBR(total)} — clique para detalhar e baixar`
                      : 'Sem vencimentos neste dia'
                  }
                  className={cn(
                    'relative min-h-[86px] rounded-lg border p-1.5 text-left transition-all',
                    doMes ? 'bg-card' : 'bg-muted/30 text-muted-foreground',
                    'cursor-pointer hover:border-primary hover:shadow-sm',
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
                  {lista.length > 0 ? (
                    <div className="mt-1 space-y-0.5">
                      <div
                        className={cn(
                          'text-[11px] font-bold leading-tight',
                          vencido ? 'text-destructive' : 'text-foreground'
                        )}
                      >
                        {formatBR(total)}
                      </div>
                      <div className="truncate text-[10px] text-muted-foreground">{nomeConta(lista[0])}</div>
                      {lista.length > 1 && (
                        <div className="truncate text-[10px] text-muted-foreground">+{lista.length - 1} título(s)</div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-1 text-[10px] text-muted-foreground/60">—</div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-primary/20 border border-primary/40" /> Com vencimento
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-destructive/20 border border-destructive/40" /> Vencido
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm ring-2 ring-primary/60" /> Hoje
          </span>
          <span>Clique em qualquer dia para detalhar e baixar as contas.</span>
        </div>

        {/* Totais por dia do mês */}
        {!isLoading && diasComContas.length > 0 && (
          <div className="mt-4 rounded-lg border bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <CalendarCheck className="h-4 w-4 text-primary" />
                Totais por dia de vencimento
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-muted-foreground">{diasComContas.length} dia(s) com vencimento</span>
                <Badge className="bg-primary/10 text-primary hover:bg-primary/10">
                  Total do mês {formatBR(resumoMes.total)}
                </Badge>
                <Badge variant="outline">Total na grade {formatBR(totalGrade)}</Badge>
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto divide-y">
              {diasComContas.map((d) => (
                <button
                  key={d.chave}
                  type="button"
                  onClick={() => abrirDia(d.chave)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-primary/5"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={cn('font-semibold', d.vencido && 'text-destructive')}>
                      {format(parseISO(d.chave), 'dd/MM/yyyy')}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {format(parseISO(d.chave), 'EEEE', { locale: ptBR })}
                    </span>
                    <Badge variant="secondary" className="text-[10px]">
                      {d.contas.length} título(s)
                    </Badge>
                    {d.vencido && (
                      <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/10 text-[10px]">
                        vencido
                      </Badge>
                    )}
                  </span>
                  <span className={cn('font-bold', d.vencido ? 'text-destructive' : 'text-foreground')}>
                    {formatBR(d.total)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {!isLoading && diasComContas.length === 0 && (
          <div className="mt-4 rounded-lg border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">
            Nenhum título em aberto com vencimento em {format(mesRef, 'MMMM yyyy', { locale: ptBR })}.
          </div>
        )}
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
