import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import type { ResumoSafraComparativo } from "@/lib/analiseSafra";

const moeda = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);

const num = (v: number | null | undefined, dec = 0) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

const configComparativo: ChartConfig = {
  receita: { label: "Receita (R$)", color: "hsl(var(--chart-2))" },
  custoTotal: { label: "Custo (R$)", color: "hsl(var(--chart-4))" },
  margemBruta: { label: "Margem (R$)", color: "hsl(var(--chart-1))" },
};

interface Props {
  dados: ResumoSafraComparativo[];
  carregando: boolean;
}

/** Comparativo entre safras: produção, custo, receita e margem lado a lado. */
export function AnaliseSafraComparativo({ dados, carregando }: Props) {
  if (carregando) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-[320px] w-full rounded-xl" />
        <Skeleton className="h-[240px] w-full rounded-xl" />
      </div>
    );
  }

  if (!dados.length) {
    return (
      <Card>
        <CardContent className="py-16 text-center text-muted-foreground">
          Nenhuma safra com dados suficientes para comparar.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Receita, custo e margem por safra</CardTitle>
          <CardDescription>Comparação financeira entre as safras com dados lançados</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={configComparativo} className="h-[320px] w-full aspect-auto">
            <BarChart data={dados} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="nome" tickLine={false} axisLine={false} fontSize={11} interval={0} height={50} />
              <YAxis
                tickLine={false}
                axisLine={false}
                fontSize={11}
                width={56}
                tickFormatter={(v) =>
                  new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 }).format(Number(v))
                }
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="receita" fill="var(--color-receita)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="custoTotal" fill="var(--color-custoTotal)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="margemBruta" fill="var(--color-margemBruta)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Indicadores comparados</CardTitle>
          <CardDescription>Área, produtividade, custo por saca e preço médio de cada safra</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Safra</TableHead>
                <TableHead className="text-right">Área (ha)</TableHead>
                <TableHead className="text-right">Sacas</TableHead>
                <TableHead className="text-right">sc/ha</TableHead>
                <TableHead className="text-right">Custo/saca</TableHead>
                <TableHead className="text-right">Preço médio</TableHead>
                <TableHead className="text-right">Margem</TableHead>
                <TableHead className="text-right">% vendido</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dados.map((d) => (
                <TableRow key={d.safraId}>
                  <TableCell className="font-medium">
                    {d.nome}
                    {d.cultura ? <span className="text-muted-foreground"> — {d.cultura}</span> : null}
                  </TableCell>
                  <TableCell className="text-right">{num(d.areaHa, 1)}</TableCell>
                  <TableCell className="text-right">{num(d.sacas, 0)}</TableCell>
                  <TableCell className="text-right">{num(d.produtividadeScHa, 1)}</TableCell>
                  <TableCell className="text-right">{moeda(d.custoSaca)}</TableCell>
                  <TableCell className="text-right">{moeda(d.precoMedioSaca)}</TableCell>
                  <TableCell
                    className={`text-right font-medium ${d.margemBruta >= 0 ? "text-success" : "text-destructive"}`}
                  >
                    {moeda(d.margemBruta)}
                  </TableCell>
                  <TableCell className="text-right">{num(d.percentualVendido, 1)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
