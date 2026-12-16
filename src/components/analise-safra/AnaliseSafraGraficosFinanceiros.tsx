import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { AnaliseSafra } from "@/lib/analiseSafra";

const configReceitaCusto: ChartConfig = {
  vendaValor: { label: "Receita (R$)", color: "hsl(var(--chart-2))" },
  custoValor: { label: "Custo (R$)", color: "hsl(var(--chart-4))" },
};

const configAcumulado: ChartConfig = {
  colheitaAcumulada: { label: "Colheita acumulada (sc)", color: "hsl(var(--chart-1))" },
  vendaAcumulada: { label: "Venda acumulada (sc)", color: "hsl(var(--chart-2))" },
};

const configCompradores: ChartConfig = {
  valor: { label: "Valor (R$)", color: "hsl(var(--chart-3))" },
};

const moedaCurta = (v: number) =>
  new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(v);

/** Gráficos financeiros e de escoamento da safra. */
export function AnaliseSafraGraficosFinanceiros({ analise }: { analise: AnaliseSafra }) {
  const serie = analise.serieMensal;

  let colheitaAcumulada = 0;
  let vendaAcumulada = 0;
  const acumulado = serie.map((m) => {
    colheitaAcumulada += m.colheitaSacas;
    vendaAcumulada += m.vendaSacas;
    return {
      label: m.label,
      colheitaAcumulada,
      vendaAcumulada,
    };
  });

  const compradores = analise.compradores.slice(0, 8);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Receita x custo por mês</CardTitle>
          <CardDescription>Quanto a safra faturou e quanto custou em cada mês</CardDescription>
        </CardHeader>
        <CardContent>
          {serie.length ? (
            <ChartContainer config={configReceitaCusto} className="h-[280px] w-full aspect-auto">
              <BarChart data={serie} margin={{ left: 4, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={52}
                  tickFormatter={(v) => moedaCurta(Number(v))}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="vendaValor" fill="var(--color-vendaValor)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="custoValor" fill="var(--color-custoValor)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Sem movimentações financeiras registradas nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Colheita x venda acumuladas</CardTitle>
          <CardDescription>Ritmo de escoamento da produção ao longo da safra</CardDescription>
        </CardHeader>
        <CardContent>
          {acumulado.length ? (
            <ChartContainer config={configAcumulado} className="h-[280px] w-full aspect-auto">
              <AreaChart data={acumulado} margin={{ left: 4, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="fillColheita" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-colheitaAcumulada)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-colheitaAcumulada)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillVenda" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-vendaAcumulada)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-vendaAcumulada)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="colheitaAcumulada"
                  stroke="var(--color-colheitaAcumulada)"
                  fill="url(#fillColheita)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="vendaAcumulada"
                  stroke="var(--color-vendaAcumulada)"
                  fill="url(#fillVenda)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Sem colheitas ou vendas registradas nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Receita por comprador</CardTitle>
          <CardDescription>Top {compradores.length} compradores em valor negociado</CardDescription>
        </CardHeader>
        <CardContent>
          {compradores.length ? (
            <ChartContainer config={configCompradores} className="h-[300px] w-full aspect-auto">
              <BarChart data={compradores} layout="vertical" margin={{ left: 8, right: 24, top: 8 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  tickFormatter={(v) => moedaCurta(Number(v))}
                />
                <YAxis
                  type="category"
                  dataKey="nome"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={150}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="valor" fill="var(--color-valor)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Nenhuma venda registrada nesta safra.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
