import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import type { AnaliseSafra } from "@/lib/analiseSafra";

const CORES = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--primary))",
  "hsl(var(--info))",
  "hsl(var(--warning))",
];

const configEvolucao: ChartConfig = {
  colheitaSacas: { label: "Colheita (sacas)", color: "hsl(var(--chart-1))" },
  vendaSacas: { label: "Venda (sacas)", color: "hsl(var(--chart-2))" },
};

const configPlantio: ChartConfig = {
  plantioHa: { label: "Plantio (ha)", color: "hsl(var(--chart-3))" },
};

const configLavouras: ChartConfig = {
  producaoSacas: { label: "Produção (sacas)", color: "hsl(var(--chart-1))" },
};

const configCustos: ChartConfig = {
  total: { label: "Custo (R$)", color: "hsl(var(--chart-3))" },
};

const moedaCurta = (v: number) =>
  new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(v);

export function AnaliseSafraGraficos({ analise }: { analise: AnaliseSafra }) {
  const serie = analise.serieMensal;
  const custos = analise.custos.map((c, i) => ({ ...c, fill: CORES[i % CORES.length] }));
  const lavouras = analise.lavouras.slice(0, 8);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Evolução da safra por mês</CardTitle>
          <CardDescription>Colheita e venda em sacas ao longo dos meses</CardDescription>
        </CardHeader>
        <CardContent>
          {serie.length ? (
            <ChartContainer config={configEvolucao} className="h-[280px] w-full aspect-auto">
              <LineChart data={serie} margin={{ left: 4, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="colheitaSacas"
                  stroke="var(--color-colheitaSacas)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="vendaSacas"
                  stroke="var(--color-vendaSacas)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Sem colheitas ou vendas registradas nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Área plantada por mês</CardTitle>
          <CardDescription>Hectares de plantio lançados na safra</CardDescription>
        </CardHeader>
        <CardContent>
          {serie.length ? (
            <ChartContainer config={configPlantio} className="h-[280px] w-full aspect-auto">
              <BarChart data={serie} margin={{ left: 4, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={48} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="plantioHa" fill="var(--color-plantioHa)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Sem plantios registrados nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Composição do custo de produção</CardTitle>
          <CardDescription>Participação de cada insumo no custo total</CardDescription>
        </CardHeader>
        <CardContent>
          {custos.length ? (
            <ChartContainer config={configCustos} className="h-[280px] w-full aspect-auto">
              <PieChart>
                <ChartTooltip
                  content={<ChartTooltipContent nameKey="label" formatter={(v) => moedaCurta(Number(v))} />}
                />
                <Pie data={custos} dataKey="total" nameKey="label" innerRadius={55} outerRadius={95} paddingAngle={2}>
                  {custos.map((c) => (
                    <Cell key={c.chave} fill={c.fill} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Sem custos lançados nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Produção por lavoura</CardTitle>
          <CardDescription>Top {lavouras.length} lavouras em sacas produzidas</CardDescription>
        </CardHeader>
        <CardContent>
          {lavouras.length ? (
            <ChartContainer config={configLavouras} className="h-[280px] w-full aspect-auto">
              <BarChart data={lavouras} layout="vertical" margin={{ left: 8, right: 16, top: 8 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis type="number" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis
                  type="category"
                  dataKey="lavoura"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  width={110}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="producaoSacas" fill="var(--color-producaoSacas)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-sm text-muted-foreground py-12 text-center">
              Sem lavouras com produção nesta safra.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
