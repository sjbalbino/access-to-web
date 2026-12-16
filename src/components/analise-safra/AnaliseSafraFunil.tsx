import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Sprout, Wheat, ShoppingCart, TrendingUp } from "lucide-react";
import type { AnaliseSafra } from "@/lib/analiseSafra";

const num = (v: number | null | undefined, dec = 0) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

const moeda = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

interface Etapa {
  titulo: string;
  valor: string;
  detalhe: string;
  percentual: number;
  icon: typeof Sprout;
  cor: string;
  barra: string;
}

/** Funil visual da safra: plantio → colheita → venda → resultado. */
export function AnaliseSafraFunil({ analise }: { analise: AnaliseSafra }) {
  const k = analise.kpis;
  const sacasVendidas = k.kgVendido / 60;

  const etapas: Etapa[] = [
    {
      titulo: "Plantio",
      valor: `${num(k.areaPlantadaHa, 1)} ha`,
      detalhe: `Custo de ${moeda(k.custoTotal)} (${moeda(k.custoHa)}/ha)`,
      percentual: k.areaPlantadaHa > 0 ? 100 : 0,
      icon: Sprout,
      cor: "bg-success/10 text-success",
      barra: "bg-success",
    },
    {
      titulo: "Colheita",
      valor: `${num(k.sacas, 0)} sc`,
      detalhe: `${num(k.areaColhidaHa, 1)} ha colhidos • ${num(k.produtividadeScHa, 1)} sc/ha`,
      percentual: Math.min(k.percentualColhido, 100),
      icon: Wheat,
      cor: "bg-warning/10 text-warning",
      barra: "bg-warning",
    },
    {
      titulo: "Venda",
      valor: `${num(sacasVendidas, 0)} sc`,
      detalhe: `${moeda(k.receitaRealizada)} • ${moeda(k.precoMedioSaca)}/sc`,
      percentual: Math.min(k.percentualVendido, 100),
      icon: ShoppingCart,
      cor: "bg-info/10 text-info",
      barra: "bg-info",
    },
    {
      titulo: "Resultado",
      valor: moeda(k.margemBruta),
      detalhe: `${moeda(k.margemHa)} por hectare • custo ${moeda(k.custoSaca)}/sc`,
      percentual:
        k.receitaRealizada > 0
          ? Math.max(0, Math.min((k.margemBruta / k.receitaRealizada) * 100, 100))
          : 0,
      icon: TrendingUp,
      cor: k.margemBruta >= 0 ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
      barra: k.margemBruta >= 0 ? "bg-primary" : "bg-destructive",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Funil da safra</CardTitle>
        <CardDescription>
          Do plantio ao resultado: quanto entrou em área, quanto foi colhido, vendido e o que sobrou de margem
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {etapas.map((etapa, i) => {
            const Icon = etapa.icon;
            return (
              <div key={etapa.titulo} className="relative">
                <div className="rounded-xl border border-border/60 bg-card p-4 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {etapa.titulo}
                    </span>
                    <span className={`rounded-lg p-1.5 ${etapa.cor}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="text-xl font-bold text-foreground mt-2 truncate">{etapa.valor}</p>
                  <p className="text-xs text-muted-foreground mt-1 min-h-[2rem]">{etapa.detalhe}</p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${etapa.barra}`}
                      style={{ width: `${etapa.percentual}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {num(etapa.percentual, 1)}% da etapa anterior
                  </p>
                </div>
                {i < etapas.length - 1 && (
                  <ArrowRight className="hidden md:block h-4 w-4 text-muted-foreground/50 absolute -right-3.5 top-1/2 -translate-y-1/2" />
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
