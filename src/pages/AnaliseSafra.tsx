import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useSafras } from "@/hooks/useSafras";
import { useAnaliseSafra, useComparativoSafras } from "@/hooks/useAnaliseSafra";
import { AnaliseSafraKpis } from "@/components/analise-safra/AnaliseSafraKpis";
import { AnaliseSafraFunil } from "@/components/analise-safra/AnaliseSafraFunil";
import { AnaliseSafraGraficos } from "@/components/analise-safra/AnaliseSafraGraficos";
import { AnaliseSafraGraficosFinanceiros } from "@/components/analise-safra/AnaliseSafraGraficosFinanceiros";
import { AnaliseSafraTabelas } from "@/components/analise-safra/AnaliseSafraTabelas";
import { AnaliseSafraComparativo } from "@/components/analise-safra/AnaliseSafraComparativo";
import { gerarAnaliseSafraPdf, planilhasAnaliseSafra } from "@/lib/analiseSafraPdf";
import { captureNextRelatorio, cancelPendingCapture, type RelatorioPayload } from "@/lib/relatorioViewer";
import { PreviewRelatorioDialog } from "@/components/relatorios/PreviewRelatorioDialog";
import { loadPdfBrand } from "@/lib/pdfBrand";
import { toast } from "@/hooks/use-toast";
import { BarChart3, FileDown, Loader2, RefreshCw, Sprout } from "lucide-react";

export default function AnaliseSafra() {
  const { data: safras, isLoading: carregandoSafras } = useSafras();
  const [safraId, setSafraId] = useState("");
  const [gerando, setGerando] = useState(false);
  const [previewPayload, setPreviewPayload] = useState<RelatorioPayload | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    loadPdfBrand().catch(() => {});
  }, []);

  // Seleciona automaticamente a safra principal (ou a primeira da lista).
  useEffect(() => {
    if (safraId || !safras?.length) return;
    const principal = safras.find((s: any) => s.is_principal) || safras[0];
    if (principal) setSafraId(principal.id);
  }, [safras, safraId]);

  const { data: analise, isLoading, isFetching, refetch } = useAnaliseSafra(safraId || null);

  const safraSelecionada = useMemo(
    () => safras?.find((s: any) => s.id === safraId),
    [safras, safraId],
  );

  // Comparativo: até 6 safras mais recentes (inclui a selecionada).
  const idsComparativo = useMemo(() => {
    const lista = (safras || []).map((s: any) => s.id as string);
    const base = lista.slice(0, 6);
    return safraId && !base.includes(safraId) ? [safraId, ...base].slice(0, 6) : base;
  }, [safras, safraId]);

  const { data: comparativo, isLoading: carregandoComparativo } = useComparativoSafras(idsComparativo);

  const gerarRelatorio = async () => {
    if (!analise) {
      toast({
        title: "Nada para gerar",
        description: "Selecione uma safra com dados de plantio, colheita ou venda.",
        variant: "destructive",
      });
      return;
    }
    setGerando(true);
    try {
      const captura = captureNextRelatorio(planilhasAnaliseSafra(analise));
      gerarAnaliseSafraPdf(analise);
      const payload = await captura;
      setPreviewPayload(payload);
      setPreviewOpen(true);
    } catch (err) {
      cancelPendingCapture();
      toast({
        title: "Erro ao gerar relatório",
        description: err instanceof Error ? err.message : "Falha desconhecida",
        variant: "destructive",
      });
    } finally {
      setGerando(false);
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="Análise da Safra"
        description="Visão gerencial do plantio, colheita, custos e vendas da safra"
        icon={<BarChart3 className="h-6 w-6" />}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`h-4 w-4 mr-1 ${isFetching ? "animate-spin" : ""}`} />
              Atualizar
            </Button>
            <Button size="sm" onClick={gerarRelatorio} disabled={gerando || !analise}>
              {gerando ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4 mr-1" />
              )}
              Gerar relatório
            </Button>
          </div>
        }
      />

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="w-full sm:max-w-sm">
              <Label htmlFor="safra-analise" className="text-sm font-medium">
                Safra
              </Label>
              <Select value={safraId} onValueChange={setSafraId} disabled={carregandoSafras}>
                <SelectTrigger id="safra-analise" className="mt-1.5">
                  <SelectValue placeholder="Selecione a safra" />
                </SelectTrigger>
                <SelectContent>
                  {(safras || []).map((s: any) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nome}
                      {s.culturas?.nome ? ` — ${s.culturas.nome}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {safraSelecionada && (
              <div className="text-sm text-muted-foreground pb-2">
                <span className="inline-flex items-center gap-1.5">
                  <Sprout className="h-4 w-4 text-success" />
                  {(safraSelecionada as any).culturas?.nome || "Cultura não informada"}
                  {(safraSelecionada as any).status ? ` • ${(safraSelecionada as any).status}` : ""}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-[320px] w-full rounded-xl" />
        </div>
      ) : !analise ? (
        <Card>
          <CardContent className="py-16 text-center">
            <BarChart3 className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-muted-foreground">
              Selecione uma safra para visualizar a análise gerencial.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <AnaliseSafraKpis kpis={analise.kpis} />
          <AnaliseSafraFunil analise={analise} />

          <Tabs defaultValue="producao" className="w-full">
            <TabsList className="w-full sm:w-auto flex-wrap h-auto">
              <TabsTrigger value="producao">Produção</TabsTrigger>
              <TabsTrigger value="financeiro">Financeiro</TabsTrigger>
              <TabsTrigger value="detalhamento">Detalhamento</TabsTrigger>
              <TabsTrigger value="comparativo">Comparativo de safras</TabsTrigger>
            </TabsList>

            <TabsContent value="producao" className="mt-4">
              <AnaliseSafraGraficos analise={analise} />
            </TabsContent>

            <TabsContent value="financeiro" className="mt-4">
              <AnaliseSafraGraficosFinanceiros analise={analise} />
            </TabsContent>

            <TabsContent value="detalhamento" className="mt-4">
              <AnaliseSafraTabelas analise={analise} />
            </TabsContent>

            <TabsContent value="comparativo" className="mt-4">
              <AnaliseSafraComparativo
                dados={comparativo || []}
                carregando={carregandoComparativo}
              />
            </TabsContent>
          </Tabs>
        </div>
      )}

      <PreviewRelatorioDialog
        payload={previewPayload}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      />
    </AppLayout>
  );
}
