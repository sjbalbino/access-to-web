import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { AnaliseSafra } from "@/lib/analiseSafra";

const moeda = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const num = (v: number | null | undefined, dec = 0) =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

export function AnaliseSafraTabelas({ analise }: { analise: AnaliseSafra }) {
  const { lavouras, custos, compradores, alertas, kpis } = analise;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Desempenho por lavoura</CardTitle>
          <CardDescription>Área, produção, produtividade e custo de cada lavoura</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {lavouras.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lavoura</TableHead>
                  <TableHead className="text-right">Área (ha)</TableHead>
                  <TableHead className="text-right">Sacas</TableHead>
                  <TableHead className="text-right">sc/ha</TableHead>
                  <TableHead className="text-right">Custo/saca</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lavouras.map((l) => (
                  <TableRow key={l.controleId}>
                    <TableCell className="font-medium">{l.lavoura}</TableCell>
                    <TableCell className="text-right">{num(l.areaHa, 1)}</TableCell>
                    <TableCell className="text-right">{num(l.producaoSacas, 0)}</TableCell>
                    <TableCell className="text-right">{num(l.produtividadeScHa, 1)}</TableCell>
                    <TableCell className="text-right">{moeda(l.custoSaca)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Nenhuma lavoura com plantio, colheita ou custo nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Composição do custo</CardTitle>
          <CardDescription>
            Custo total de {moeda(kpis.custoTotal)} • {moeda(kpis.custoHa)}/ha
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {custos.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Insumo / etapa</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">%</TableHead>
                  <TableHead className="text-right">R$/ha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {custos.map((c) => (
                  <TableRow key={c.chave}>
                    <TableCell className="font-medium">{c.label}</TableCell>
                    <TableCell className="text-right">{moeda(c.total)}</TableCell>
                    <TableCell className="text-right">{num(c.percentual, 1)}%</TableCell>
                    <TableCell className="text-right">{moeda(c.custoHa)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Nenhum custo de plantio ou aplicação lançado nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Vendas por comprador</CardTitle>
          <CardDescription>Contratos e notas fiscais sem contrato somados</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {compradores.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Comprador</TableHead>
                  <TableHead className="text-right">Sacas</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-right">R$/saca</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {compradores.map((c) => (
                  <TableRow key={c.nome}>
                    <TableCell className="font-medium">{c.nome}</TableCell>
                    <TableCell className="text-right">{num(c.sacas, 0)}</TableCell>
                    <TableCell className="text-right">{moeda(c.valor)}</TableCell>
                    <TableCell className="text-right">{moeda(c.precoSaca)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Nenhuma venda registrada nesta safra.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pontos de atenção</CardTitle>
          <CardDescription>Leitura automática da situação da safra</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {alertas.map((a, i) => {
            const positivo = /equilibrada/i.test(a);
            const critico = /atenção|abaixo/i.test(a);
            const Icon = positivo ? CheckCircle2 : critico ? AlertTriangle : Info;
            return (
              <div
                key={i}
                className="flex items-start gap-3 rounded-lg bg-muted/50 p-3"
              >
                <Icon
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    positivo ? "text-success" : critico ? "text-destructive" : "text-info"
                  }`}
                />
                <p className="text-sm text-foreground">{a}</p>
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2 pt-2">
            <Badge variant="outline">Contratado: {num(kpis.contratadoKg / 60, 0)} sc</Badge>
            <Badge variant="outline">Entregue: {num(kpis.kgVendidoContrato / 60, 0)} sc</Badge>
            <Badge variant="outline">Saldo contratos: {num(kpis.saldoContratosKg / 60, 0)} sc</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
