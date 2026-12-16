import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Wheat,
  Sprout,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Percent,
  type LucideIcon,
} from "lucide-react";
import type { AnaliseSafraKpis as AnaliseSafraKpisData } from "@/lib/analiseSafra";

const moeda = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

const num = (v: number | null | undefined, dec = 0) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

interface KpiItem {
  titulo: string;
  valor: string;
  detalhe: string;
  icon: LucideIcon;
  cor: string;
}

export function AnaliseSafraKpis({ kpis }: { kpis: AnaliseSafraKpisData }) {
  const itens: KpiItem[] = [
    {
      titulo: "Área plantada",
      valor: `${num(kpis.areaPlantadaHa, 1)} ha`,
      detalhe: `${num(kpis.areaColhidaHa, 1)} ha colhidos (${num(kpis.percentualColhido, 1)}%)`,
      icon: Sprout,
      cor: "bg-success/10 text-success",
    },
    {
      titulo: "Produção",
      valor: `${num(kpis.sacas, 0)} sc`,
      detalhe: kpis.produtividadeScHa
        ? `${num(kpis.produtividadeScHa, 1)} sc/ha de produtividade`
        : "Produtividade não calculada",
      icon: Wheat,
      cor: "bg-warning/10 text-warning",
    },
    {
      titulo: "Custo de produção",
      valor: moeda(kpis.custoTotal),
      detalhe: `${moeda(kpis.custoSaca)}/saca • ${moeda(kpis.custoHa)}/ha`,
      icon: DollarSign,
      cor: "bg-destructive/10 text-destructive",
    },
    {
      titulo: "Receita realizada",
      valor: moeda(kpis.receitaRealizada),
      detalhe: `${num(kpis.kgVendido / 60, 0)} sc vendidas • ${num(kpis.percentualVendido, 1)}% da produção`,
      icon: ShoppingCart,
      cor: "bg-info/10 text-info",
    },
    {
      titulo: "Margem bruta",
      valor: moeda(kpis.margemBruta),
      detalhe: `${moeda(kpis.margemHa)} por hectare`,
      icon: TrendingUp,
      cor: kpis.margemBruta >= 0 ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive",
    },
    {
      titulo: "Preço médio",
      valor: kpis.precoMedioSaca ? `${moeda(kpis.precoMedioSaca)}/sc` : "-",
      detalhe: `${kpis.totalContratos} contrato(s) • ${kpis.totalNotasDiretas} NF-e sem contrato`,
      icon: Percent,
      cor: "bg-chart-5/10 text-chart-5",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {itens.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.titulo} className="card-hover">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-muted-foreground">{item.titulo}</p>
                  <p className="text-2xl font-bold text-foreground mt-1 truncate">{item.valor}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.detalhe}</p>
                </div>
                <div className={cn("rounded-lg p-2 shrink-0", item.cor)}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
