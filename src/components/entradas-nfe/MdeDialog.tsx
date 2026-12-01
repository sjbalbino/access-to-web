import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { resolverOuCriarProdutos } from "@/lib/autoProdutoEntrada";
import { usePaginacao } from "@/hooks/usePaginacao";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Search, Download, FileText, Check, X, HelpCircle, Loader2, Import, Globe, Eye, Printer, FileCode, CheckCircle2, Info } from "lucide-react";
import { useInscricoesCompletas } from "@/hooks/useInscricoesCompletas";
import { useMde, type NfeRecebida } from "@/hooks/useMde";
import { formatNumber } from "@/lib/formatters";
import { parseNfeXml } from "@/lib/nfeXmlParser";
import { resolverInscricaoDestinatario } from "@/lib/inscricaoDestinatarioXml";
import { useCreateEntradaNfe, useEntradasPorChaves, normalizarChaveAcesso } from "@/hooks/useEntradasNfe";
import { supabase } from "@/integrations/supabase/client";
import { DanfePdfViewer } from "@/components/notas-fiscais/DanfePdfViewer";
import { XmlViewerDialog, xmlViewerInitialState, type XmlViewerState } from "@/components/entradas-nfe/XmlViewerDialog";
import { EntradaProgressoDialog } from "@/components/entradas-nfe/EntradaProgressoDialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";


interface MdeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const manifestacaoLabels: Record<string, string> = {
  ciencia: "Ciência",
  confirmacao: "Confirmada",
  desconhecimento: "Desconhecida",
  nao_realizada: "Não Realizada",
};

const manifestacaoVariants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  ciencia: "outline",
  confirmacao: "default",
  desconhecimento: "destructive",
  nao_realizada: "secondary",
};

function formatCpfCnpj(value?: string | null) {
  if (!value) return "";
  const v = value.replace(/\D/g, "");
  if (v.length === 14) return v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
  if (v.length === 11) return v.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
  return v;
}

export function MdeDialog({ open, onOpenChange }: MdeDialogProps) {
  const [inscricaoId, setInscricaoId] = useState<string>("");
  const { data: inscricoes } = useInscricoesCompletas();
  const { isLoading, nfesRecebidas, returnMessage, clearReturnMessage, consultarDestinatarias, consultarPorChave, carregarCache, manifestar, obterXml, downloadXml, downloadDanfe } = useMde();
  const createEntrada = useCreateEntradaNfe();
  const [importingChave, setImportingChave] = useState<string | null>(null);
  const [progresso, setProgresso] = useState<{ etapa: number; numero: string | null; emitente: string | null } | null>(null);
  const [chaveBusca, setChaveBusca] = useState("");
  const RECENT_KEYS_STORAGE = "mde:chaves-recentes";
  const [chavesRecentes, setChavesRecentes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEYS_STORAGE);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const salvarChaveRecente = (chave: string) => {
    const c = (chave || "").replace(/\D/g, "");
    if (c.length !== 44) return;
    setChavesRecentes((prev) => {
      const next = [c, ...prev.filter((k) => k !== c)].slice(0, 10);
      try { localStorage.setItem(RECENT_KEYS_STORAGE, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const removerChaveRecente = (chave: string) => {
    setChavesRecentes((prev) => {
      const next = prev.filter((k) => k !== chave);
      try { localStorage.setItem(RECENT_KEYS_STORAGE, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };
  const [filtroBusca, setFiltroBusca] = useState("");
  const [filtroManifest, setFiltroManifest] = useState<string>("all");
  const [filtroDataIni, setFiltroDataIni] = useState("");
  const [filtroDataFim, setFiltroDataFim] = useState("");

  // Throttle Sincronizar DFe: 1x por hora por inscrição (NT SEFAZ)
  // Escopo APENAS da sessão atual do diálogo — não persistir em localStorage,
  // para que o botão inicie sempre liberado ao abrir/selecionar a IE.
  const SYNC_MIN_INTERVAL_MS = 60 * 60 * 1000;
  const [lastSyncByInscricao, setLastSyncByInscricao] = useState<Record<string, number>>({});
  const writeLastSync = (id: string) => {
    if (!id) return;
    setLastSyncByInscricao((prev) => ({ ...prev, [id]: Date.now() }));
  };
  const [nowTs, setNowTs] = useState(() => Date.now());
  useEffect(() => {
    if (!open) return;
    const t = setInterval(() => setNowTs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [open]);
  // Reset dos timestamps ao fechar o diálogo (garante estado limpo na próxima abertura)
  useEffect(() => {
    if (!open) setLastSyncByInscricao({});
  }, [open]);
  const lastSyncTs = inscricaoId ? (lastSyncByInscricao[inscricaoId] ?? 0) : 0;
  const msSinceLastSync = lastSyncTs ? nowTs - lastSyncTs : Infinity;
  const msRestantesSync = Math.max(0, SYNC_MIN_INTERVAL_MS - msSinceLastSync);
  const syncBloqueado = !!inscricaoId && lastSyncTs > 0 && msRestantesSync > 0;
  const formatMmSs = (ms: number) => {
    const s = Math.ceil(ms / 1000);
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  };

  const [danfePreview, setDanfePreview] = useState<{ open: boolean; loading: boolean; pdfData: Uint8Array | null; downloadUrl: string | null; filename: string; titulo: string; chave: string; manifestacao_destinatario: string | null }>({ open: false, loading: false, pdfData: null, downloadUrl: null, filename: "danfe.pdf", titulo: "", chave: "", manifestacao_destinatario: null });
  const [xmlViewer, setXmlViewer] = useState<XmlViewerState>(xmlViewerInitialState);

  const handleVisualizarXml = async (chave: string, numero?: string | null) => {
    setXmlViewer({ open: true, loading: true, xml: null, filename: `nfe_${chave}.xml`, titulo: `XML - NF-e nº ${numero || chave}` });
    const xml = await obterXml(inscricaoId, chave);
    setXmlViewer((prev) => {
      if (!prev.open) return prev;
      if (!xml) return xmlViewerInitialState;
      return { ...prev, loading: false, xml };
    });
  };

  const closeXmlViewer = () => setXmlViewer(xmlViewerInitialState);

  const handleVisualizarDanfe = async (nfe: NfeRecebida) => {
    const filename = `DANFE-${nfe.numero || nfe.chave}.pdf`;
    setDanfePreview({ open: true, loading: true, pdfData: null, downloadUrl: null, filename, titulo: `DANFE - NF-e nº ${nfe.numero || ""}`, chave: nfe.chave, manifestacao_destinatario: nfe.manifestacao_destinatario || null });
    try {
      const { data, error } = await supabase.functions.invoke("focus-nfe-mde", {
        body: { action: "download_danfe", inscricaoId, chave: nfe.chave },
      });
      if (error) throw new Error(error.message);
      const blob = data instanceof Blob ? data : new Blob([data as BlobPart], { type: "application/pdf" });
      const arrayBuffer = await blob.arrayBuffer();
      const pdfData = new Uint8Array(arrayBuffer);
      const downloadUrl = URL.createObjectURL(blob);
      setDanfePreview((prev) => ({ ...prev, loading: false, pdfData, downloadUrl }));
    } catch (e: any) {
      toast.error("Erro ao carregar DANFE", { description: e?.message });
      setDanfePreview({ open: false, loading: false, pdfData: null, downloadUrl: null, filename: "danfe.pdf", titulo: "", chave: "", manifestacao_destinatario: null });
    }
  };

  const closeDanfePreview = () => {
    setDanfePreview((prev) => {
      if (prev.downloadUrl) URL.revokeObjectURL(prev.downloadUrl);
      return { open: false, loading: false, pdfData: null, downloadUrl: null, filename: "danfe.pdf", titulo: "", chave: "", manifestacao_destinatario: null };
    });
  };

  const handleImprimirDanfePreview = () => {
    if (!danfePreview.downloadUrl) return;
    const frame = document.createElement("iframe");
    frame.style.position = "fixed";
    frame.style.right = "0";
    frame.style.bottom = "0";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    frame.src = danfePreview.downloadUrl;
    frame.onload = () => {
      try { frame.contentWindow?.focus(); frame.contentWindow?.print(); } catch (err) { console.error(err); }
    };
    document.body.appendChild(frame);
    setTimeout(() => { try { document.body.removeChild(frame); } catch { /* ignore */ } }, 60000);
  };

  // Valor adiado: a digitação responde na hora e o filtro roda em segundo plano
  const filtroBuscaAdiado = useDeferredValue(filtroBusca);
  const nfesFiltradas = useMemo(() => {
    const term = filtroBuscaAdiado.trim().toLowerCase();
    return nfesRecebidas.filter((n) => {
      if (term) {
        const hay = `${n.nome} ${n.cnpj} ${n.chave} ${n.numero} ${n.serie}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      if (filtroManifest !== "all") {
        if (filtroManifest === "sem" && n.manifestacao_destinatario) return false;
        if (filtroManifest !== "sem" && n.manifestacao_destinatario !== filtroManifest) return false;
      }
      if (filtroDataIni || filtroDataFim) {
        const d = n.data_emissao ? new Date(n.data_emissao).toISOString().slice(0, 10) : "";
        if (filtroDataIni && d < filtroDataIni) return false;
        if (filtroDataFim && d > filtroDataFim) return false;
      }
      return true;
    });
  }, [nfesRecebidas, filtroBuscaAdiado, filtroManifest, filtroDataIni, filtroDataFim]);

  const temFiltroAtivo =
    filtroBusca.trim() !== "" ||
    filtroManifest !== "all" ||
    filtroDataIni !== "" ||
    filtroDataFim !== "";


  // Paginação padrão (20 por página) — evita renderizar milhares de linhas
  const { dadosPaginados: nfesPagina, paginaAtual, totalPaginas, setPaginaAtual } = usePaginacao(nfesFiltradas, 20);

  // Detecta quais chaves já possuem entrada gerada no sistema
  // (pareamento centralizado em useEntradasPorChaves — normaliza p/ 44 dígitos)
  const chavesDaLista = useMemo(
    () => nfesPagina.map((n) => normalizarChaveAcesso(n.chave)).filter(Boolean),
    [nfesPagina]
  );
  const { data: entradasExistentes } = useEntradasPorChaves(chavesDaLista);



  const limparFiltros = () => {
    setFiltroBusca("");
    setFiltroManifest("all");
    setFiltroDataIni("");
    setFiltroDataFim("");
  };

  const inscricoesEmissoras = useMemo(() => {
    return (inscricoes || []).filter((i: any) => {
      if (!i.ativa || !i.emitente_id) return false;
      const len = (i.cpf_cnpj || "").replace(/\D/g, "").length;
      return len === 11 || len === 14;
    });
  }, [inscricoes]);

  const inscricaoSelecionada = useMemo(
    () => inscricoesEmissoras.find((i: any) => i.id === inscricaoId),
    [inscricoesEmissoras, inscricaoId]
  );

  // Uma linha por titular (CPF/CNPJ): nome do sócio + documento
  const titulares = useMemo(() => {
    const map = new Map<string, { key: string; nome: string; cpf: string; ids: string[] }>();
    for (const i of inscricoesEmissoras as any[]) {
      const key = (i.cpf_cnpj || "").replace(/\D/g, "");
      const nomeBase = (i.produtores?.nome || String(i.nome || "").split(" - ")[0] || "").trim().toUpperCase();
      const t = map.get(key);
      if (t) t.ids.push(i.id);
      else map.set(key, { key, nome: nomeBase, cpf: i.cpf_cnpj, ids: [i.id] });
    }
    return Array.from(map.values()).sort((a, b) => a.nome.localeCompare(b.nome));
  }, [inscricoesEmissoras]);

  const titularSelecionadoKey = useMemo(
    () => titulares.find((t) => t.ids.includes(inscricaoId))?.key,
    [titulares, inscricaoId]
  );

  const handleConsultar = async () => {
    if (!inscricaoId) return;
    if (syncBloqueado) {
      toast.warning(`Aguarde ${formatMmSs(msRestantesSync)} para nova sincronização (NT SEFAZ: 1x por hora).`);
      return;
    }
    // Trava de créditos: a sincronização geral consome 1 crédito por documento
    // no provedor (ACBr). Confirma antes e sugere a busca por chave.
    const ok = window.confirm(
      "A sincronização busca até 50 documentos da SEFAZ e pode consumir até 50 créditos na ACBr API.\n\n" +
      "Precisa apenas de uma nota específica? Cancele e use a busca por Chave de Acesso (1 crédito).\n\n" +
      "Deseja continuar com a sincronização?"
    );
    if (!ok) return;
    writeLastSync(inscricaoId);
    setNowTs(Date.now());
    await consultarDestinatarias(inscricaoId);
  };

  // Auto-seleciona a primeira inscrição emissora quando o diálogo abre
  const LAST_INSCRICAO_KEY = "mde:last-inscricao";
  useEffect(() => {
    if (!open) return;
    if (inscricaoId) return;
    const last = (() => { try { return localStorage.getItem(LAST_INSCRICAO_KEY) || ""; } catch { return ""; } })();
    const preferida = inscricoesEmissoras.find((i: any) => i.id === last) || inscricoesEmissoras[0];
    if (preferida) setInscricaoId(preferida.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, inscricoesEmissoras]);

  useEffect(() => {
    if (open && inscricaoId) {
      try { localStorage.setItem(LAST_INSCRICAO_KEY, inscricaoId); } catch { /* ignore */ }
      // Ao selecionar a inscrição, apenas carrega o cache local das NF-es
      // já encontradas. A busca na SEFAZ só ocorre quando o usuário clica
      // manualmente em "Sincronizar SEFAZ".
      carregarCache(inscricaoId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inscricaoId, open]);

  const handleConsultarChave = async () => {
    if (!inscricaoId || !chaveBusca) return;
    salvarChaveRecente(chaveBusca);
    const encontrados = await consultarPorChave(inscricaoId, chaveBusca);
    if (encontrados.length > 0) {
      // Mostra a nota localizada na tabela, sem filtros que a escondam
      setFiltroManifest("all");
      setFiltroDataIni("");
      setFiltroDataFim("");
      setFiltroBusca(chaveBusca);
    }
  };

  const handleManifestar = async (chave: string, tipo: string) => {
    if (!inscricaoId) return;
    const ok = await manifestar(inscricaoId, chave, tipo);
    // Reconsulta apenas a nota manifestada: a listagem geral do DFe não devolve
    // notas fora da janela de ~90 dias e sobrescreveria o status recém-gravado.
    if (ok) await consultarPorChave(inscricaoId, chave);
  };


  const handleImportar = async (nfe: NfeRecebida) => {
    if (!inscricaoId) return;
    setImportingChave(nfe.chave);
    setProgresso({ etapa: 0, numero: nfe.numero ?? null, emitente: (nfe as any).nome ?? null });
    const etapa = (n: number) => setProgresso((p) => (p ? { ...p, etapa: n } : p));
    try {
      // Guarda anti-duplicidade: já existe entrada com esta chave?
      const chaveLimpa = (nfe.chave || "").replace(/\D/g, "");
      if (chaveLimpa) {
        const { data: existentes, error: errExist } = await supabase
          .from("entradas_nfe")
          .select("id, numero_nfe, status")
          .eq("chave_acesso", chaveLimpa)
          .limit(1);
        if (errExist) {
          console.error("[MdE] erro ao verificar duplicidade:", errExist);
          toast.error("Falha ao verificar se a NF-e já foi importada. Tente novamente.");
          return;
        }
        const existente = existentes?.[0];
        if (existente) {
          toast.warning(
            `NF-e ${existente.numero_nfe || ""} já importada (status: ${existente.status}). Importação ignorada.`
          );
          return;
        }
      }

      etapa(1);
      const xmlText = await downloadXml(inscricaoId, nfe.chave);
      if (!xmlText) return;

      const parsed = parseNfeXml(xmlText);
      etapa(2);
      setProgresso((p) => (p ? { ...p, numero: parsed.numero, emitente: parsed.emitente.nome } : p));

      // 1. A nota pertence à IE informada no destinatário do XML (a consulta do
      // DFe é feita pelo CPF/CNPJ do titular e traz notas de todas as granjas).
      const resolucao = resolverInscricaoDestinatario(
        (inscricoes || []) as any,
        parsed.destinatario,
        inscricaoId
      );
      const inscricaoDestinoId = resolucao.inscricaoId;
      if (resolucao.trocou) {
        toast.info(
          `Entrada vinculada à inscrição estadual do destinatário da nota (IE ${resolucao.ieXml}).`
        );
      }

      // 2. Buscar granja_id e tenant_id a partir da inscrição de destino
      const { data: insc } = await supabase
        .from("inscricoes_produtor")
        .select("granja_id, granjas(tenant_id)")
        .eq("id", inscricaoDestinoId)
        .maybeSingle();

      const granjaId = insc?.granja_id;
      const tenantId = (insc?.granjas as any)?.tenant_id;

      if (!granjaId || !tenantId) {
        throw new Error("Inscrição sem granja ou empresa contratante vinculada.");
      }

      // 2. Buscar ou Criar Fornecedor
      const cnpjCpf = (parsed.emitente.cnpj || parsed.emitente.cpf || "").replace(/\D/g, "");
      let fornecedorId = null;

      if (cnpjCpf) {
        const { data: fornecedores } = await supabase
          .from("clientes_fornecedores")
          .select("id")
          .or(`cpf_cnpj.eq.${cnpjCpf},cpf_cnpj.eq.${formatCpfCnpj(cnpjCpf)}`)
          .maybeSingle();

        if (fornecedores) {
          fornecedorId = fornecedores.id;
        } else {
          // Criar fornecedor
          const { data: novoFornecedor, error: createError } = await supabase
            .from("clientes_fornecedores")
            .insert({
              nome: parsed.emitente.nome,
              cpf_cnpj: cnpjCpf,
              inscricao_estadual: parsed.emitente.inscricaoEstadual,
              logradouro: parsed.emitente.logradouro,
              numero: parsed.emitente.numero,
              bairro: parsed.emitente.bairro,
              cidade: parsed.emitente.cidade,
              uf: parsed.emitente.uf,
              cep: parsed.emitente.cep,
              ativo: true,
              tenant_id: tenantId,
              tipo: 'fornecedor'
            })
            .select("id")
            .single();
          
          if (!createError && novoFornecedor) {
            fornecedorId = novoFornecedor.id;
          }
        }
      }

      // CFOP da entrada = inverso do CFOP mais usado nos itens (5102 → 1102, 6102 → 2102)
      const contCfop = new Map<string, number>();
      for (const it of parsed.itens) {
        const c = String(it.cfop || '').replace(/\D/g, '').slice(0, 4);
        if (c.length !== 4) continue;
        const k = (({ '5': '1', '6': '2', '7': '3' } as Record<string, string>)[c[0]] ?? c[0]) + c.slice(1);
        contCfop.set(k, (contCfop.get(k) ?? 0) + 1);
      }
      const cfopEntradaCodigo = [...contCfop.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      let cfopEntradaId: string | null = null;
      if (cfopEntradaCodigo) {
        const { data: cf } = await supabase.from("cfops").select("id").eq("codigo", cfopEntradaCodigo).eq("tipo", "entrada").limit(1);
        cfopEntradaId = cf?.[0]?.id ?? null;
      }
      // Safra = safra principal da empresa (a que está sendo colhida/plantada)
      const { data: safraPrinc } = await supabase.from("safras").select("id").eq("tenant_id", tenantId).eq("is_principal", true).limit(1);

      const header: Record<string, unknown> = {
        granja_id: granjaId,
        cfop_id: cfopEntradaId,
        safra_id: safraPrinc?.[0]?.id ?? null,
        inscricao_produtor_id: inscricaoDestinoId,
        fornecedor_id: fornecedorId,
        numero_nfe: parsed.numero,
        serie: parsed.serie,
        chave_acesso: nfe.chave,
        data_emissao: parsed.dataEmissao,
        data_entrada: new Date().toISOString().split("T")[0],
        natureza_operacao: parsed.naturezaOperacao,
        valor_produtos: parsed.totais.valorProdutos,
        valor_frete: parsed.totais.valorFrete,
        valor_seguro: parsed.totais.valorSeguro,
        valor_desconto: parsed.totais.valorDesconto,
        valor_outras_despesas: parsed.totais.valorOutrasDespesas,
        valor_ipi: parsed.totais.valorIpi,
        valor_icms: parsed.totais.valorIcms,
        valor_icms_st: parsed.totais.valorIcmsSt,
        valor_pis: parsed.totais.valorPis,
        valor_cofins: parsed.totais.valorCofins,
        valor_total: parsed.totais.valorTotal,
        modo_entrada: "xml",
        status: "pendente",
        xml_content: xmlText,
        _duplicatas: parsed.duplicatas,
      };

      // 3. Preparar itens e tentar auto-vincular produtos
      etapa(3);
      const { ids: prodIds, criados } = await resolverOuCriarProdutos(parsed.itens, fornecedorId);
      if (criados) toast.info(`${criados} produto(s) cadastrado(s) automaticamente.`);
      const itens = parsed.itens.map((item, i) => {
        const existingProd = prodIds[i] ? { id: prodIds[i] } : null;
        return {
          produto_id: existingProd?.id || null,
          produto_xml_codigo: item.codigoProduto,
          produto_xml_descricao: item.descricao,
          produto_xml_ncm: item.ncm,
          cfop: item.cfop,
          unidade_medida: item.unidade,
          quantidade: item.quantidade,
          valor_unitario: item.valorUnitario,
          valor_total: item.valorTotal,
          valor_desconto: item.valorDesconto,
          cst_icms: item.cstIcms,
          base_icms: item.baseIcms,
          aliq_icms: item.aliqIcms,
          valor_icms: item.valorIcms,
          cst_ipi: item.cstIpi,
          base_ipi: item.baseIpi,
          aliq_ipi: item.aliqIpi,
          valor_ipi: item.valorIpi,
          cst_pis: item.cstPis,
          base_pis: item.basePis,
          aliq_pis: item.aliqPis,
          valor_pis: item.valorPis,
          cst_cofins: item.cstCofins,
          base_cofins: item.baseCofins,
          aliq_cofins: item.aliqCofins,
          valor_cofins: item.valorCofins,
          vinculado: !!existingProd?.id,
        };
      });

      etapa(4);
      await createEntrada.mutateAsync({ ...header, itens });
    } catch (error) {
      console.error("Erro ao importar NF-e:", error);
    } finally {
      setImportingChave(null);
      setProgresso(null);
    }
  };

  return (
    <>
    <EntradaProgressoDialog etapa={progresso?.etapa ?? null} numero={progresso?.numero} emitente={progresso?.emitente} />
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Globe className="h-6 w-6 text-blue-600" />
            NF-es Recebidas (DFe)
          </DialogTitle>
          <DialogDescription>
            Notas fiscais emitidas contra o CNPJ desta empresa e manifestação do destinatário.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mb-6 mt-4">
          <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-col items-center justify-center text-center">
            <span className="text-sm text-muted-foreground uppercase font-semibold">Total</span>
            <span className="text-3xl font-bold mt-1">{nfesRecebidas.length}</span>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-col items-center justify-center text-center border-l-4 border-l-amber-500">
            <span className="text-sm text-amber-600 uppercase font-semibold">Sem manifestação</span>
            <span className="text-3xl font-bold mt-1 text-amber-600">
              {nfesRecebidas.filter(n => !n.manifestacao_destinatario).length}
            </span>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-col items-center justify-center text-center border-l-4 border-l-blue-500">
            <span className="text-sm text-blue-600 uppercase font-semibold">Ciência</span>
            <span className="text-3xl font-bold mt-1 text-blue-600">
              {nfesRecebidas.filter(n => n.manifestacao_destinatario === "ciencia").length}
            </span>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-col items-center justify-center text-center border-l-4 border-l-green-500">
            <span className="text-sm text-green-600 uppercase font-semibold">Confirmadas</span>
            <span className="text-3xl font-bold mt-1 text-green-600">
              {nfesRecebidas.filter(n => n.manifestacao_destinatario === "confirmacao").length}
            </span>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-col items-center justify-center text-center border-l-4 border-l-orange-500">
            <span className="text-sm text-orange-600 uppercase font-semibold">Desconhecidas</span>
            <span className="text-3xl font-bold mt-1 text-orange-600">
              {nfesRecebidas.filter(n => n.manifestacao_destinatario === "desconhecimento").length}
            </span>
          </div>
          <div className="bg-white p-4 rounded-lg border shadow-sm flex flex-col items-center justify-center text-center border-l-4 border-l-red-500">
            <span className="text-sm text-red-600 uppercase font-semibold">Não realizadas</span>
            <span className="text-3xl font-bold mt-1 text-red-600">
              {nfesRecebidas.filter(n => n.manifestacao_destinatario === "nao_realizada").length}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-start mb-6 bg-slate-50 p-6 rounded-lg border">
          <div className="flex-1 min-w-[300px]">
            <label className="text-sm font-medium mb-1.5 block">Titular / Sócio (CPF ou CNPJ do Certificado)</label>
            <Select
              isSearchable
              value={titularSelecionadoKey || undefined}
              onValueChange={(key) => {
                const t = titulares.find((x) => x.key === key);
                if (t && !t.ids.includes(inscricaoId)) setInscricaoId(t.ids[0]);
              }}
            >
              <SelectTrigger className="bg-white h-11">
                <SelectValue placeholder="Selecione o titular para consultar" />
              </SelectTrigger>

              <SelectContent>
                {titulares.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    Nenhum titular com emitente NF-e configurado.
                  </div>
                ) : (
                  titulares.map((t) => (
                    <SelectItem key={t.key} value={t.key}>
                      {t.nome} — {formatCpfCnpj(t.cpf)}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1.5 ml-1">
              A consulta na SEFAZ traz todas as notas emitidas contra este CPF/CNPJ, de todas as granjas.
            </p>

          </div>
          <Button
            onClick={handleConsultar}
            disabled={!inscricaoId || isLoading || syncBloqueado}
            className="bg-blue-600 hover:bg-blue-700 h-11 px-8 font-semibold shadow-md mt-[26px]"
            title={syncBloqueado ? `NT SEFAZ: aguarde ${formatMmSs(msRestantesSync)} para nova sincronização (limite de 1x por hora).` : undefined}
          >
            {isLoading ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <Search className="h-5 w-5 mr-2" />}
            {syncBloqueado ? `Aguarde ${formatMmSs(msRestantesSync)}` : "Sincronizar DFe"}
          </Button>
        </div>

        <div className="flex flex-wrap gap-3 items-end mb-2 bg-blue-50/40 p-4 rounded-lg border border-blue-100">
          <div className="flex-1 min-w-[320px]">
            <label className="text-sm font-medium mb-1.5 block">Buscar NF-e por Chave de Acesso (44 dígitos)</label>
            <Input
              value={chaveBusca}
              onChange={(e) => setChaveBusca(e.target.value.replace(/\D/g, "").slice(0, 44))}
              placeholder="00000000000000000000000000000000000000000000"
              className="bg-white h-11 font-mono text-sm"
              maxLength={44}
              list="chaves-recentes-dl"
            />
            <datalist id="chaves-recentes-dl">
              {chavesRecentes.map((k) => (
                <option key={k} value={k} />
              ))}
            </datalist>
          </div>
          <Button
            onClick={handleConsultarChave}
            disabled={!inscricaoId || isLoading || chaveBusca.length !== 44}
            variant="outline"
            className="h-11 px-6 font-semibold border-blue-300 text-blue-700 hover:bg-blue-100"
          >
            {isLoading ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <Search className="h-5 w-5 mr-2" />}
            Buscar por Chave
          </Button>
        </div>

        {chavesRecentes.length > 0 && (
          <div className="mb-6 px-1">
            <div className="text-xs font-medium text-slate-600 mb-1.5">Chaves recentes (clique para reutilizar)</div>
            <div className="flex flex-wrap gap-1.5">
              {chavesRecentes.map((k) => (
                <span key={k} className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-md px-2 py-1 text-[11px] font-mono">
                  <button type="button" className="hover:text-blue-700" onClick={() => setChaveBusca(k)} title="Usar esta chave">
                    {k.slice(0, 6)}…{k.slice(-6)}
                  </button>
                  <button type="button" className="text-slate-400 hover:text-destructive" onClick={() => removerChaveRecente(k)} title="Remover">×</button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="font-semibold mb-1 flex items-center gap-2">
            <HelpCircle className="h-4 w-4" /> Como baixar o XML completo da SEFAZ
          </div>
          <ol className="list-decimal ml-5 space-y-1">
            <li><b>Manifeste</b> a NF-e (menu de ações da linha): <b>Ciência da Operação</b> libera o XML; use <b>Confirmação</b> se for dar entrada no estoque.</li>
            <li><b>Aguarde alguns segundos a alguns minutos</b> — a SEFAZ precisa processar a manifestação e disponibilizar o XML no serviço de distribuição (DFe). Em horários de pico pode levar mais tempo.</li>
            <li>Depois clique em <b>XML</b> para baixar o arquivo ou <b>Importar</b> para dar entrada automática.</li>
          </ol>
          <p className="mt-2 text-xs text-amber-800">
            Observação: notas localizadas pela <b>chave de acesso</b> entram nesta lista, mas o XML completo (<code>nfeProc</code>) só é entregue pela SEFAZ <b>após</b> a manifestação ser processada.
          </p>
        </div>


        {nfesRecebidas.length > 0 && (
          <div className="flex flex-wrap gap-3 items-end mb-4 bg-slate-50/60 p-4 rounded-lg border">
            <div className="flex-1 min-w-[220px]">
              <label className="text-xs font-medium mb-1 block text-slate-600">Buscar (emitente, CNPJ, nº, chave)</label>
              <Input value={filtroBusca} onChange={(e) => setFiltroBusca(e.target.value)} placeholder="Digite para filtrar..." className="bg-white h-9" />
            </div>
            <div className="w-52">
              <label className="text-xs font-medium mb-1 block text-slate-600">Manifestação</label>
              <Select value={filtroManifest} onValueChange={setFiltroManifest}>
                <SelectTrigger className="bg-white h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="sem">Sem manifestação</SelectItem>
                  <SelectItem value="ciencia">Ciência</SelectItem>
                  <SelectItem value="confirmacao">Confirmada</SelectItem>
                  <SelectItem value="desconhecimento">Desconhecida</SelectItem>
                  <SelectItem value="nao_realizada">Não realizada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-40">
              <label className="text-xs font-medium mb-1 block text-slate-600">Emissão de</label>
              <Input type="date" value={filtroDataIni} onChange={(e) => setFiltroDataIni(e.target.value)} className="bg-white h-9" />
            </div>
            <div className="w-40">
              <label className="text-xs font-medium mb-1 block text-slate-600">até</label>
              <Input type="date" value={filtroDataFim} onChange={(e) => setFiltroDataFim(e.target.value)} className="bg-white h-9" />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={limparFiltros}
              disabled={!temFiltroAtivo}
              className="h-9 text-xs"
            >
              Limpar
            </Button>
            {temFiltroAtivo && (
              <Badge variant="outline" className="h-6 text-[11px] border-amber-300 bg-amber-50 text-amber-800">
                Filtro ativo
              </Badge>
            )}
            <span className="text-xs text-slate-500 ml-auto font-medium">{nfesFiltradas.length} de {nfesRecebidas.length}</span>
          </div>
        )}

        {inscricaoId && !isLoading && nfesRecebidas.length === 0 && !syncBloqueado && (
          <Alert className="mb-4 border-blue-200 bg-blue-50 text-blue-900 [&>svg]:text-blue-600">
            <Info className="h-4 w-4" />
            <AlertTitle>Nenhuma NF-e no cache desta IE</AlertTitle>
            <AlertDescription>
              Clique em <b>Sincronizar SEFAZ</b> para buscar as notas fiscais recebidas para esta inscrição na SEFAZ.
            </AlertDescription>
          </Alert>
        )}

        <div className="rounded-xl border shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow className="hover:bg-slate-50 border-b-2">
                <TableHead className="whitespace-nowrap font-bold text-slate-700 py-4 px-6">Emitente</TableHead>
                <TableHead className="whitespace-nowrap font-bold text-slate-700 py-4 px-6">Nº / Série</TableHead>
                <TableHead className="whitespace-nowrap font-bold text-slate-700 py-4 px-6 text-center">Emissão</TableHead>
                <TableHead className="whitespace-nowrap font-bold text-slate-700 py-4 px-6 text-right">Valor</TableHead>
                <TableHead className="whitespace-nowrap font-bold text-slate-700 py-4 px-6">Status</TableHead>
                <TableHead className="text-right whitespace-nowrap font-bold text-slate-700 py-4 px-6">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {nfesFiltradas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-20 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="h-10 w-10 text-slate-200" />
                      <p className="text-lg font-medium text-slate-400">
                        {isLoading ? "Consultando SEFAZ..." : "Selecione uma inscrição e clique em Sincronizar DFe"}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                nfesPagina.map((nfe) => {
                  const chaveLimpa = normalizarChaveAcesso(nfe.chave);
                  const entradaExistente = chaveLimpa ? entradasExistentes?.[chaveLimpa] : undefined;

                  const jaTemEntrada = !!entradaExistente;
                  const manifestacaoProcessada = !!nfe.manifestacao_destinatario;
                  const xmlDisponivel = manifestacaoProcessada && !!nfe.nome;

                  // A SEFAZ mantém o XML disponível no serviço de distribuição por
                  // cerca de 90 dias após a emissão. Passado esse prazo, o XML só
                  // pode ser obtido diretamente com o emitente.
                  const DIAS_JANELA_DFE = 90;
                  const emissaoMs = nfe.data_emissao ? new Date(nfe.data_emissao).getTime() : NaN;
                  const diasDesdeEmissao = Number.isFinite(emissaoMs)
                    ? Math.floor((Date.now() - emissaoMs) / 86_400_000)
                    : null;
                  const foraDaJanelaSefaz =
                    diasDesdeEmissao !== null && diasDesdeEmissao > DIAS_JANELA_DFE;

                  const statusProcessamento:
                    | "pendente"
                    | "aguardando"
                    | "expirado"
                    | "pronto"
                    | "entrada" = jaTemEntrada
                    ? "entrada"
                    : !manifestacaoProcessada
                      ? foraDaJanelaSefaz
                        ? "expirado"
                        : "pendente"
                      : xmlDisponivel
                        ? "pronto"
                        : foraDaJanelaSefaz
                          ? "expirado"
                          : "aguardando";
                  const statusLabels: Record<typeof statusProcessamento, string> = {
                    pendente: "Manifestação pendente",
                    aguardando: "XML pendente na SEFAZ",
                    expirado: "XML fora do prazo da SEFAZ",
                    pronto: "Pronto p/ entrada",
                    entrada: entradaExistente?.numero_nfe
                      ? `Entrada gerada Nº ${entradaExistente.numero_nfe}`
                      : "Entrada gerada",
                  };

                  const statusClasses: Record<typeof statusProcessamento, string> = {
                    pendente: "text-amber-700 border-amber-300 bg-amber-50",
                    aguardando: "text-blue-700 border-blue-300 bg-blue-50",
                    expirado: "text-slate-700 border-slate-300 bg-slate-100",
                    pronto: "text-emerald-700 border-emerald-300 bg-emerald-50",
                    entrada: "text-violet-700 border-violet-300 bg-violet-50",
                  };
                  const bloqueioTitle = foraDaJanelaSefaz && !xmlDisponivel
                    ? `Emitida há ${diasDesdeEmissao} dias: a SEFAZ não distribui mais o XML (limite de ~${DIAS_JANELA_DFE} dias). Solicite o arquivo XML ao emitente e importe por arquivo.`
                    : manifestacaoProcessada
                      ? xmlDisponivel
                        ? undefined
                        : "Aguardando SEFAZ liberar o XML completo (nfeProc) após a manifestação"
                      : "Manifeste a NF-e primeiro para liberar o XML completo";
                  const entradaTitle = jaTemEntrada
                    ? `Entrada já gerada para esta NF-e${entradaExistente?.numero_nfe ? ` (Nº ${entradaExistente.numero_nfe})` : ""}`
                    : undefined;
                  const danfeBloqueioTitle = xmlDisponivel
                    ? undefined
                    : bloqueioTitle;

                  return (
                  <TableRow key={nfe.chave} className="hover:bg-blue-50/30 transition-colors border-b last:border-0">
                    <TableCell className="py-4 px-6">
                      <div className="flex flex-col gap-0.5">
                        {nfe.nome ? (
                          <span className="font-bold text-[13px] text-slate-900 uppercase leading-tight">{nfe.nome}</span>
                        ) : (
                          <span className="font-semibold text-[13px] text-amber-600 leading-tight">Aguardando manifestação</span>
                        )}
                        <span className="text-xs font-medium text-slate-500">{formatCpfCnpj(nfe.cnpj)}</span>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 select-all">{nfe.chave}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-slate-700">{nfe.numero || "-"}</span>
                        <span className="text-xs text-slate-400 font-mono">/ {nfe.serie || "-"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-center text-sm px-6 text-slate-600">
                      {nfe.data_emissao
                        ? new Date(nfe.data_emissao).toLocaleDateString("pt-BR")
                        : "-"}
                    </TableCell>
                    <TableCell className="text-right font-bold text-slate-800 px-6">
                      {formatNumber(nfe.valor || 0)}
                    </TableCell>
                    <TableCell className="px-6">
                      <div className="flex flex-col gap-1.5">
                        <Badge variant="outline" className={`${statusClasses[statusProcessamento]} w-fit text-[11px] h-5 font-semibold whitespace-nowrap`}>
                          {statusLabels[statusProcessamento]}
                        </Badge>
                        {nfe.manifestacao_destinatario ? (
                          <Badge variant={manifestacaoVariants[nfe.manifestacao_destinatario] || "secondary"} className="w-fit text-[11px] h-5">
                            {manifestacaoLabels[nfe.manifestacao_destinatario] || nfe.manifestacao_destinatario}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 w-fit text-[11px] h-5">Sem manifestação</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right px-6">
                      <div className="flex gap-2 justify-end items-center">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-9 px-3 flex items-center gap-2 text-xs font-semibold hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
                          disabled={!manifestacaoProcessada || isLoading || jaTemEntrada}
                          title={jaTemEntrada ? entradaTitle : bloqueioTitle}
                          onClick={() => handleVisualizarXml(nfe.chave, nfe.numero)}
                         >
                          <FileCode className="h-4 w-4" /> XML
                        </Button>

                        <Button
                          variant="default"
                          size="sm"
                          className="h-9 px-3 flex items-center gap-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:hover:bg-slate-400"
                          disabled={!manifestacaoProcessada || isLoading || importingChave === nfe.chave || jaTemEntrada}
                          title={entradaTitle || bloqueioTitle}
                          onClick={() => handleImportar(nfe)}
                        >
                          {importingChave === nfe.chave ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : jaTemEntrada ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Import className="h-4 w-4" />
                          )}
                          {jaTemEntrada ? "Entrada gerada" : "Dar entrada"}
                        </Button>

                        <div className="flex items-center gap-2">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                size="sm"
                                className="h-9 bg-blue-600 hover:bg-blue-700 text-xs font-bold px-4 shadow-sm disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center gap-1.5"
                                disabled={isLoading || jaTemEntrada || manifestacaoProcessada}
                                title={
                                  jaTemEntrada
                                    ? entradaTitle
                                    : nfe.manifestacao_destinatario
                                      ? `Manifestação já registrada: ${manifestacaoLabels[nfe.manifestacao_destinatario] || nfe.manifestacao_destinatario}`
                                      : "Registrar manifestação do destinatário"
                                }
                              >
                                {manifestacaoProcessada && <CheckCircle2 className="h-4 w-4" />}
                                {manifestacaoProcessada ? "Já manifestado" : "Manifestar"}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-60 p-2">
                              <DropdownMenuItem className="rounded-md py-2.5 cursor-pointer" onClick={() => handleManifestar(nfe.chave, "ciencia")}>
                                <HelpCircle className="h-4 w-4 mr-2 text-blue-500" /> Ciência da Operação
                              </DropdownMenuItem>
                              <DropdownMenuItem className="rounded-md py-2.5 cursor-pointer" onClick={() => handleManifestar(nfe.chave, "confirmacao")}>
                                <Check className="h-4 w-4 mr-2 text-green-500" /> Confirmação da Operação
                              </DropdownMenuItem>
                              <DropdownMenuItem className="rounded-md py-2.5 cursor-pointer" onClick={() => handleManifestar(nfe.chave, "desconhecimento")}>
                                <X className="h-4 w-4 mr-2 text-orange-500" /> Desconhecimento da Operação
                              </DropdownMenuItem>
                              <DropdownMenuItem className="rounded-md py-2.5 cursor-pointer" onClick={() => handleManifestar(nfe.chave, "nao_realizada")}>
                                <X className="h-4 w-4 mr-2 text-red-500" /> Operação Não Realizada
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>

                        </div>

                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 text-indigo-500 hover:text-indigo-700 hover:bg-indigo-50 disabled:opacity-40 disabled:cursor-not-allowed"
                          title={jaTemEntrada ? entradaTitle : (danfeBloqueioTitle || "Visualizar DANFe")}
                          disabled={!xmlDisponivel || isLoading || jaTemEntrada}
                          onClick={() => handleVisualizarDanfe(nfe)}
                        >
                          <Eye className="h-5 w-5" />
                        </Button>

                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 text-slate-400 hover:text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                          title={jaTemEntrada ? entradaTitle : (danfeBloqueioTitle || "Baixar DANFe")}
                          disabled={!xmlDisponivel || isLoading || jaTemEntrada}
                          onClick={() => downloadDanfe(inscricaoId, nfe.chave)}
                        >
                          <FileText className="h-5 w-5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )})
              )}
            </TableBody>
          </Table>
          {totalPaginas > 1 && (
            <div className="flex items-center justify-between gap-2 border-t p-3 text-sm">
              <span className="text-muted-foreground">Página {paginaAtual} de {totalPaginas}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={paginaAtual <= 1} onClick={() => setPaginaAtual(paginaAtual - 1)}>Anterior</Button>
                <Button variant="outline" size="sm" disabled={paginaAtual >= totalPaginas} onClick={() => setPaginaAtual(paginaAtual + 1)}>Próxima</Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    <AlertDialog open={!!returnMessage} onOpenChange={(nextOpen) => !nextOpen && clearReturnMessage()}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{returnMessage?.title || "Retorno"}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4 text-left text-sm text-slate-700">
              <div className="max-h-[45vh] overflow-y-auto whitespace-pre-line rounded-md border bg-slate-50 p-4 font-medium leading-relaxed">
                {returnMessage?.message}
              </div>
              {!!returnMessage?.details?.length && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  {returnMessage.details.map((detail) => (
                    <div key={detail}>{detail}</div>
                  ))}
                </div>
              )}
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={clearReturnMessage}>Entendi</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <Dialog open={danfePreview.open} onOpenChange={(o) => { if (!o) closeDanfePreview(); }}>
      <DialogContent className="max-w-6xl w-[95vw] h-[92vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-4 py-3 border-b flex-row items-center justify-between space-y-0">
          <DialogTitle className="text-base truncate flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {danfePreview.titulo}
          </DialogTitle>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" variant="outline" onClick={handleImprimirDanfePreview} disabled={!danfePreview.downloadUrl}>
              <Printer className="h-4 w-4 mr-1" /> Imprimir
            </Button>
            {danfePreview.downloadUrl && (
              <Button size="sm" asChild>
                <a href={danfePreview.downloadUrl} download={danfePreview.filename}>
                  <Download className="h-4 w-4 mr-1" /> PDF
                </a>
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => danfePreview.chave && handleVisualizarXml(danfePreview.chave)}
              disabled={!danfePreview.manifestacao_destinatario || !danfePreview.chave || isLoading}
              title={danfePreview.manifestacao_destinatario ? undefined : "Manifeste a NF-e primeiro para liberar o XML completo"}
            >
              <FileCode className="h-4 w-4 mr-1" /> XML
            </Button>
            <Button size="sm" variant="ghost" onClick={closeDanfePreview}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>
        <div className="flex-1 min-h-0 overflow-hidden bg-muted/30">
          {danfePreview.loading || !danfePreview.downloadUrl ? (
            <div className="flex items-center justify-center h-full"><Spinner /></div>
          ) : (
            <iframe
              src={danfePreview.downloadUrl}
              title={danfePreview.titulo}
              className="w-full h-full border-0 bg-white"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>

    <XmlViewerDialog state={xmlViewer} onClose={closeXmlViewer} />
    </>
  );
}
