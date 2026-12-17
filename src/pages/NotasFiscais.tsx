import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Eye, Trash2, Download, XCircle, FileText, FileEdit, RotateCcw, Mail, Ban, RefreshCw, Send, AlertCircle, Copy, FileSearch, ChevronDown, ChevronUp, ChevronRight, ChevronsDown, ChevronsUp, MoreHorizontal, Pencil } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useEmitentesNfe } from "@/hooks/useEmitentesNfe";
import { ContraNotaDialog, ContraNotaData } from "@/components/notas-fiscais/ContraNotaDialog";
import { EnviarEmailNfeDialog } from "@/components/notas-fiscais/EnviarEmailNfeDialog";
import { EnviarWhatsappNfeDialog } from "@/components/notas-fiscais/EnviarWhatsappNfeDialog";
import { FechamentoMensalContadorDialog } from "@/components/notas-fiscais/FechamentoMensalContadorDialog";
import { DanfePdfViewer } from "@/components/notas-fiscais/DanfePdfViewer";
import { buildNotaFiscalAcoes } from "@/components/notas-fiscais/notaFiscalAcoes";
import { NotasFiscaisMobileList, type GrupoEmitenteNotas } from "@/components/notas-fiscais/NotasFiscaisMobileList";
import { DetalhesErrosSefaz } from "@/components/notas-fiscais/DetalhesErrosSefaz";
import type { ErroDetalhadoSefaz } from "@/lib/sefazRejeicoes";
import { extrairErrosDetalhados } from "@/lib/sefazRejeicoes";

import { useNotasFiscais } from "@/hooks/useNotasFiscais";
import { useAuth } from "@/contexts/AuthContext";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatDateTimeSP, formatSP } from "@/lib/datetime";

const isDateOnly = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) ||
  /T00:00:00(\.0+)?(Z|\+00:?00|-00:?00)$/.test(s);

const formatDataEmissao = (dataEmissao: string | null | undefined, createdAt: string | null | undefined) => {
  const ts = dataEmissao || createdAt;
  if (!ts) return "-";
  const dataPart = formatSP(ts, "dd/MM/yyyy");
  let horaPart = formatSP(ts, "HH:mm");
  if (dataEmissao && isDateOnly(dataEmissao) && createdAt) {
    horaPart = formatSP(createdAt, "HH:mm");
  }
  return `${dataPart} ${horaPart}`;
};
import { notaTemCce, contarCce } from "@/components/notas-fiscais/notaFiscalAcoes";
import { useFocusNfe, resolverFuncaoPorNota } from "@/hooks/useFocusNfe";
import { toast } from "sonner";
import { formatCpfCnpj } from "@/lib/formatters";
import { traduzirRejeicaoSefaz } from "@/lib/sefazRejeicoes";
import { usePaginacao } from "@/hooks/usePaginacao";
import { TablePagination } from "@/components/ui/table-pagination";
import { ComboboxFilter } from "@/components/ui/combobox-filter";

const STATUS_OPTIONS = [
  { value: "todos", label: "Todos" },
  { value: "rascunho", label: "Rascunho" },
  { value: "processando", label: "Processando" },
  { value: "autorizado", label: "Autorizada" },
  { value: "autorizada", label: "Autorizada" },
  { value: "rejeitado", label: "Rejeitada" },
  { value: "rejeitada", label: "Rejeitada" },
  { value: "cancelado", label: "Cancelada" },
  { value: "cancelada", label: "Cancelada" },
];

/**
 * Normaliza o status da NF-e para um grupo único.
 * O banco guarda tanto "autorizado" (retorno da Focus/SEFAZ) quanto "autorizada"
 * (retorno da ACBr/Unimake). Sem normalizar, filtrar por "Autorizada" escondia
 * as notas gravadas como "autorizado" — a nota aparecia como rascunho na lista.
 */
const normalizarStatus = (status: string | null | undefined): string => {
  const v = (status || "").toLowerCase().trim();
  if (v === "autorizado" || v === "autorizada") return "autorizada";
  if (v === "cancelado" || v === "cancelada") return "cancelada";
  if (v === "rejeitado" || v === "rejeitada" || v === "erro_autorizacao") return "rejeitada";
  return v;
};

const getStatusBadgeVariant = (status: string | null) => {
  switch (status) {
    case "autorizado":
    case "autorizada":
      return "default";
    case "rascunho":
      return "secondary";
    case "processando":
      return "outline";
    case "rejeitado":
    case "rejeitada":
    case "erro_autorizacao":
    case "cancelado":
    case "cancelada":
      return "destructive";
    default:
      return "outline";
  }
};

const getStatusLabel = (status: string | null) => {
  switch (status) {
    case "autorizado":
    case "autorizada":
      return "Autorizada";
    case "rascunho":
      return "Rascunho";
    case "processando":
      return "Processando";
    case "rejeitado":
    case "rejeitada":
      return "Rejeitada";
    case "erro_autorizacao":
      return "Erro Autorização";
    case "cancelado":
    case "cancelada":
      return "Cancelada";
    default:
      return status || "-";
  }
};

const formatCurrency = (value: number | null) => {
  if (!value) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

export default function NotasFiscais() {
  const navigate = useNavigate();
  const { notasFiscais, isLoading, deleteNotaFiscal } = useNotasFiscais();
  const { canEdit } = useAuth();
  const focusNfe = useFocusNfe();
  const { emitentes } = useEmitentesNfe();

  const isEmitenteCpf = (emitenteId: string | null | undefined): boolean => {
    if (!emitenteId) return false;
    const em = emitentes?.find((e: any) => e.id === emitenteId);
    const doc = (em as any)?.inscricao?.cpf_cnpj?.replace(/\D/g, "") ?? "";
    return doc.length === 11;
  };
  
  const [searchTerm, setSearchTerm] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [numeroNotaFilter, setNumeroNotaFilter] = useState("");
  const [numeroNotaInput, setNumeroNotaInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [emitenteFilter, setEmitenteFilter] = useState("todos");
  const [somenteCce, setSomenteCce] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [alsoInutilizar, setAlsoInutilizar] = useState(false);
  const [inutJustificativa, setInutJustificativa] = useState("");
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [isCartaCorrecaoDialogOpen, setIsCartaCorrecaoDialogOpen] = useState(false);
  const [isContraNotaDialogOpen, setIsContraNotaDialogOpen] = useState(false);
  const [isEnviarEmailDialogOpen, setIsEnviarEmailDialogOpen] = useState(false);
  const [isWhatsappDialogOpen, setIsWhatsappDialogOpen] = useState(false);
  const [isFechamentoOpen, setIsFechamentoOpen] = useState(false);
  const [isInutilizarDialogOpen, setIsInutilizarDialogOpen] = useState(false);
  const [selectedNota, setSelectedNota] = useState<any>(null);
  const [justificativa, setJustificativa] = useState("");
  const [correcao, setCorrecao] = useState("");
  const [inutForm, setInutForm] = useState({ emitenteId: "", serie: "1", numeroInicial: "", numeroFinal: "", justificativa: "" });
  const [motivoDialog, setMotivoDialog] = useState<{ open: boolean; titulo: string; mensagem: string; erros?: ErroDetalhadoSefaz[] }>({ open: false, titulo: "", mensagem: "", erros: [] });
  const [danfePreview, setDanfePreview] = useState<{ open: boolean; downloadUrl: string | null; pdfData: Uint8Array | null; filename: string; titulo: string; loading: boolean }>({ open: false, downloadUrl: null, pdfData: null, filename: "danfe.pdf", titulo: "", loading: false });
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = (groupKey: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  };

  const expandAllGroups = () => setCollapsedGroups(new Set());
  const collapseAllGroups = () => {
    setCollapsedGroups(new Set(grupos.map((g) => g.key)));
  };

  const handleVisualizarDanfe = async (nota: any) => {
    const ref = nota.uuid_api || `nfe_${nota.id}`;
    const filename = `DANFE-${nota.numero || ref}.pdf`;
    setDanfePreview((prev) => {
      if (prev.downloadUrl) window.URL.revokeObjectURL(prev.downloadUrl);
      return { open: true, downloadUrl: null, pdfData: null, filename, titulo: `DANFE - NF-e nº ${nota.numero || ""}`, loading: true };
    });
    try {
      const fnDownload = await resolverFuncaoPorNota(nota.id, "focus-nfe-download");
      const { data, error } = await supabase.functions.invoke(fnDownload, {
        body: { ref, tipo: "danfe", notaFiscalId: nota.id },
      });
      if (error) throw new Error(error.message);
      if (data && typeof data === "object" && "error" in data && !(data instanceof Blob) && !(data instanceof ArrayBuffer)) {
        throw new Error((data as any).error);
      }
      const blob = data instanceof Blob ? data : new Blob([data as ArrayBuffer], { type: "application/pdf" });
      const buffer = await blob.arrayBuffer();
      const pdfData = new Uint8Array(buffer);
      const downloadUrl = window.URL.createObjectURL(blob);
      setDanfePreview((prev) => ({ ...prev, downloadUrl, pdfData, loading: false }));
    } catch (e: any) {
      toast.error("Erro ao carregar DANFE", { description: e?.message });
      setDanfePreview({ open: false, downloadUrl: null, pdfData: null, filename: "danfe.pdf", titulo: "", loading: false });
    }
  };

  const closeDanfePreview = () => {
    setDanfePreview((prev) => {
      if (prev.downloadUrl) window.URL.revokeObjectURL(prev.downloadUrl);
      return { open: false, downloadUrl: null, pdfData: null, filename: "danfe.pdf", titulo: "", loading: false };
    });
  };

  const handleImprimirDanfe = () => {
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
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => { document.body.removeChild(frame); }, 1000);
    };
    document.body.appendChild(frame);
  };

  const handleConsultarRejeicao = async (nota: any) => {
    const ref = nota.uuid_api || `nfe_${nota.id}`;
    const result = await focusNfe.consultarNfe(ref, nota.id);
    const d = (result.data || {}) as Record<string, any>;
    // Detalhamento vem do retorno da consulta ou do que já ficou salvo na nota
    const errosDetalhados = (() => {
      const doRetorno = extrairErrosDetalhados(result);
      if (doRetorno.length > 0) return doRetorno;
      return extrairErrosDetalhados((nota as { erros_api?: unknown }).erros_api);
    })();
    const msg = d.mensagem_sefaz || d.motivo_status || errosDetalhados[0]?.mensagem || nota.motivo_status || result.error || "Sem detalhes retornados pela SEFAZ.";
    const codigo = d.codigo_status ? ` (código ${d.codigo_status})` : "";
    setMotivoDialog({
      open: true,
      titulo: `NF-e nº ${nota.numero} — ${d.status || nota.status}${codigo}`,
      mensagem: traduzirRejeicaoSefaz(String(msg), d.codigo_status || d.status_sefaz),
      erros: errosDetalhados,
    });
  };



  /**
   * Sincroniza o status da nota com o provedor/SEFAZ.
   * Serve para recuperar notas que foram autorizadas mas ficaram gravadas como
   * rascunho (falha de gravação após a autorização ou auto-save sobrescrevendo
   * o status). A consulta regrava status, chave, protocolo e datas no banco.
   */
  const handleConsultarStatus = async (nota: any) => {
    const ref = nota.uuid_api || nota.chave_acesso;
    if (!ref) {
      toast.error("Esta nota ainda não foi transmitida à SEFAZ", {
        description:
          "Não há referência de envio gravada. Abra a nota e clique em Emitir NF-e para transmiti-la.",
      });
      return;
    }
    const result = await focusNfe.consultarNfe(ref, nota.id);
    if (!result.success) {
      toast.error("Não foi possível consultar a nota", { description: result.error });
      return;
    }
    const d = (result.data || {}) as Record<string, any>;
    const st = normalizarStatus(d.status);
    if (st === "autorizada") {
      toast.success("NF-e autorizada — status atualizado na lista", {
        description: d.chave_nfe ? `Chave: ${d.chave_nfe}` : undefined,
      });
    } else if (st === "rejeitada") {
      toast.error("NF-e rejeitada pela SEFAZ", {
        description: d.mensagem_sefaz || d.motivo_status || "Consulte o motivo da rejeição.",
      });
    } else {
      toast.info(`Status na SEFAZ: ${d.status || "sem retorno"}`, {
        description: "A lista foi atualizada com o status retornado.",
      });
    }
  };

  const handleDuplicar = async (nota: any) => {
    try {
      // Busca completa da NF-e original
      const { data: original, error: errNota } = await supabase
        .from("notas_fiscais")
        .select("*")
        .eq("id", nota.id)
        .single();
      if (errNota || !original) throw errNota || new Error("NF-e não encontrada");

      // Evita rascunhos duplicados: rascunho se edita; devolução/contra-nota nasce da entrada
      if (original.status === "rascunho") {
        toast.error("Esta nota já é um rascunho. Edite-a em vez de duplicar.");
        return;
      }
      const nat = String(original.natureza_operacao || "").toLowerCase();
      if (String(original.finalidade) === "4" || nat.startsWith("devolu") || nat.startsWith("contra-nota")) {
        toast.error("Notas de devolução e contra-nota não podem ser duplicadas. Gere-as pela tela de Entradas de NF-e.");
        return;
      }

      const { data: itens, error: errItens } = await supabase
        .from("notas_fiscais_itens")
        .select("*")
        .eq("nota_fiscal_id", nota.id);
      if (errItens) throw errItens;

      // Remove campos fiscais / de identidade que não devem ser copiados
      const BLACKLIST = new Set([
        "id", "created_at", "updated_at",
        "numero", "chave_acesso", "protocolo_autorizacao", "uuid_api",
        "status", "xml_url", "danfe_url", "data_autorizacao",
        "motivo_status", "mensagem_sefaz", "codigo_status",
        "data_cancelamento", "justificativa_cancelamento", "protocolo_cancelamento",
        "remessa_id", "contrato_id", "compra_cereais_id",
      ]);
      const novaNota: Record<string, any> = {};
      for (const [k, v] of Object.entries(original)) {
        if (!BLACKLIST.has(k)) novaNota[k] = v;
      }
      novaNota.status = "rascunho";
      novaNota.data_emissao = new Date().toISOString();
      novaNota.natureza_operacao = `${original.natureza_operacao || ""} (cópia)`.trim();

      const { data: created, error: errCreate } = await supabase
        .from("notas_fiscais")
        .insert(novaNota as any)
        .select()
        .single();
      if (errCreate || !created) throw errCreate || new Error("Falha ao criar cópia");

      // Copia itens (sem id, created_at, e apontando para nova nota)
      if (itens && itens.length > 0) {
        const novosItens = itens.map((it: any) => {
          const { id: _i, created_at: _c, updated_at: _u, ...rest } = it;
          return { ...rest, nota_fiscal_id: created.id };
        });
        const { error: errIns } = await supabase.from("notas_fiscais_itens").insert(novosItens);
        if (errIns) throw errIns;
      }

      // Copia duplicatas de cobrança
      const { data: dups } = await supabase
        .from("notas_fiscais_duplicatas")
        .select("*")
        .eq("nota_fiscal_id", nota.id);
      if (dups && dups.length > 0) {
        const novasDups = dups.map((d: any) => {
          const { id: _i, created_at: _c, updated_at: _u, ...rest } = d;
          return { ...rest, nota_fiscal_id: created.id };
        });
        const { error: errDup } = await supabase.from("notas_fiscais_duplicatas").insert(novasDups);
        if (errDup) throw errDup;
      }

      toast.success("NF-e duplicada como rascunho. Ajuste e emita.");
      navigate(`/notas-fiscais/${created.id}`);
    } catch (e: any) {
      toast.error("Erro ao duplicar NF-e", { description: e?.message });
    }
  };

  const handleContraNotaSelect = (data: ContraNotaData) => {
    navigate("/notas-fiscais/nova", { state: { contraNotaData: data } });
  };

  const filteredNotas = notasFiscais.filter((nota) => {
    const termRaw = searchTerm.trim();
    const term = termRaw.toLowerCase();
    const termDigits = termRaw.replace(/\D/g, "");

    const norm = (v: string | null | undefined) => (v || "").toLowerCase();
    const digits = (v: string | null | undefined) => (v || "").replace(/\D/g, "");

    const matchesSearch =
      term === "" ||
      norm(nota.natureza_operacao).includes(term) ||
      norm(nota.dest_nome).includes(term) ||
      norm(nota.chave_acesso).includes(term) ||
      norm(nota.emitente?.inscricao?.nome).includes(term) ||
      norm(nota.granja?.razao_social).includes(term) ||
      norm(nota.granja?.nome_fantasia).includes(term) ||
      norm(nota.cfop?.codigo).includes(term) ||
      norm(nota.cfop?.descricao).includes(term) ||
      norm(nota.status).includes(term) ||
      (termDigits !== "" && (
        digits(nota.dest_cpf_cnpj).includes(termDigits) ||
        digits(nota.chave_acesso).includes(termDigits) ||
        digits(nota.emitente?.inscricao?.cpf_cnpj).includes(termDigits)
      ));

    const numeroNotaRaw = numeroNotaFilter.trim().replace(/\D/g, "");
    const matchesNumeroNota =
      numeroNotaRaw === "" ||
      digits(String(nota.numero ?? "")).includes(numeroNotaRaw);

    const matchesStatus =
      statusFilter === "todos" || normalizarStatus(nota.status) === normalizarStatus(statusFilter);
    const matchesEmitente = emitenteFilter === "todos" || nota.emitente_id === emitenteFilter;
    const matchesCce = !somenteCce || notaTemCce(nota as any);
    return matchesSearch && matchesNumeroNota && matchesStatus && matchesEmitente && matchesCce;
  });

  const handleDelete = async () => {
    if (!selectedNota) return;
    const isErro = ["erro_autorizacao", "rejeitada", "rejeitado"].includes(selectedNota.status);
    if (isErro && alsoInutilizar) {
      if (inutJustificativa.trim().length < 15) {
        toast.error("Justificativa da inutilização deve ter no mínimo 15 caracteres");
        return;
      }
      if (!selectedNota.emitente_id) {
        toast.error("Emitente não identificado na NF-e — não é possível inutilizar");
        return;
      }
      const res = await focusNfe.inutilizarNumeracao({
        emitenteId: selectedNota.emitente_id,
        serie: selectedNota.serie ?? 1,
        numeroInicial: selectedNota.numero,
        numeroFinal: selectedNota.numero,
        justificativa: inutJustificativa.trim(),
      });
      if (!res?.success) {
        const err = String(res?.error || "");
        const isCpfCase = /Pessoa F[íi]sica \(CPF\)|não é permitida para emitente/i.test(err);
        if (isCpfCase) {
          toast.info("Emitente é Pessoa Física (CPF) — inutilização não se aplica. Prosseguindo com a exclusão.");
        } else {
          return; // aborta exclusão se inutilização falhar por outro motivo
        }
      }
    }
    await deleteNotaFiscal.mutateAsync(selectedNota.id);
    setIsDeleteDialogOpen(false);
    setSelectedNota(null);
    setAlsoInutilizar(false);
    setInutJustificativa("");
  };

  const handleCancelar = async () => {
    // A SEFAZ exige no mínimo 15 caracteres ÚTEIS (espaços nas pontas são descartados)
    const justificativaLimpa = justificativa.trim();
    if (selectedNota && justificativaLimpa.length >= 15) {
      const ref = selectedNota.uuid_api || `nfe_${selectedNota.id}`;
      await focusNfe.cancelarNfe(ref, selectedNota.id, justificativaLimpa);
      setIsCancelDialogOpen(false);
      setSelectedNota(null);
      setJustificativa("");
    } else {
      toast.error("Justificativa deve ter no mínimo 15 caracteres");
    }
  };


  const [cceResult, setCceResult] = useState<{ open: boolean; nota: any; data: any } | null>(null);

  const handleCartaCorrecao = async () => {
    if (selectedNota && correcao.length >= 15) {
      const ref = selectedNota.uuid_api || `nfe_${selectedNota.id}`;
      const res = await focusNfe.emitirCartaCorrecao(ref, selectedNota.id, correcao);
      setIsCartaCorrecaoDialogOpen(false);
      if (res?.success) {
        setCceResult({ open: true, nota: selectedNota, data: (res as any).data ?? res });
      }
      setSelectedNota(null);
      setCorrecao("");
    } else {
      toast.error("Correção deve ter no mínimo 15 caracteres");
    }
  };


  const handleDownload = async (nota: any, tipo: "xml" | "danfe" | "xml_cancelamento" | "cce_pdf" | "cce_xml") => {
    const ref = nota.uuid_api || `nfe_${nota.id}`;
    await focusNfe.downloadArquivo(ref, tipo, nota.id);
  };

  // Fonte única de verdade das ações da NF-e (usada pela tabela e pelos cards mobile)
  const getAcoesNota = (nota: any) =>
    buildNotaFiscalAcoes(nota, {
      onVisualizar: () => navigate(`/notas-fiscais/${nota.id}`),
      onDuplicar: () => handleDuplicar(nota),
      onVisualizarDanfe: () => handleVisualizarDanfe(nota),
      onDownload: (tipo) => handleDownload(nota, tipo),
      onEnviarEmail: () => { setSelectedNota(nota); setIsEnviarEmailDialogOpen(true); },
      onEnviarWhatsapp: () => { setSelectedNota(nota); setIsWhatsappDialogOpen(true); },
      onCartaCorrecao: () => { setSelectedNota(nota); setIsCartaCorrecaoDialogOpen(true); },
      onCancelar: () => { setSelectedNota(nota); setIsCancelDialogOpen(true); },
      onConsultarRejeicao: () => handleConsultarRejeicao(nota),
      onConsultarStatus: () => handleConsultarStatus(nota),
      onCorrigirReenviar: () => navigate(`/notas-fiscais/${nota.id}`),
      onExcluir: () => {
        setSelectedNota(nota);
        setAlsoInutilizar(
          ["erro_autorizacao", "rejeitada", "rejeitado"].includes(nota.status) &&
            !!nota.numero &&
            !isEmitenteCpf(nota.emitente_id)
        );
        setIsDeleteDialogOpen(true);
      },
      consultaLoading: focusNfe.isLoading,
    });




  const {
    dadosPaginados,
    paginaAtual,
    totalPaginas,
    totalRegistros,
    setPaginaAtual,
    gerarNumerosPaginas,
  } = usePaginacao(filteredNotas || []);

  /**
   * Agrupa as notas da página por emitente, garantindo UM único grupo
   * (e um único cabeçalho) por emitente, mesmo que as notas apareçam
   * intercaladas na ordenação por data de emissão.
   */
  const grupos: GrupoEmitenteNotas[] = useMemo(() => {
    const mapa = new Map<string, GrupoEmitenteNotas>();
    (dadosPaginados as any[]).forEach((nota) => {
      const emitenteId = (nota.emitente_id ?? null) as string | null;
      const key = emitenteId ?? "__none__";
      let grupo = mapa.get(key);
      if (!grupo) {
        grupo = {
          key,
          emitenteId,
          nome: nota.emitente?.inscricao?.nome || "Sem emitente",
          ie: nota.emitente?.inscricao?.inscricao_estadual || "-",
          notas: [],
          total: 0,
        };
        mapa.set(key, grupo);
      }
      grupo.notas.push(nota);
      grupo.total += nota.total_nota || 0;
    });
    return Array.from(mapa.values());
  }, [dadosPaginados]);



  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Spinner />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="Notas Fiscais"
          description="Gerenciamento de Notas Fiscais Eletrônicas"
        />

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por destinatário, chave, natureza... (Enter para buscar)"
                value={searchInput}
                onChange={(e) => {
                  const v = e.target.value;
                  setSearchInput(v);
                  if (v === "") setSearchTerm("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setSearchTerm(searchInput);
                  }
                }}
                onBlur={() => setSearchTerm(searchInput)}
                className="pl-9"
              />
            </div>
            <div className="relative w-full sm:w-40">
              <FileSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                inputMode="numeric"
                placeholder="Nº da nota"
                value={numeroNotaInput}
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "");
                  setNumeroNotaInput(v);
                  if (v === "") setNumeroNotaFilter("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setNumeroNotaFilter(numeroNotaInput);
                  }
                }}
                onBlur={() => setNumeroNotaFilter(numeroNotaInput)}
                className="pl-9"
              />
            </div>
            <ComboboxFilter
              value={statusFilter === "todos" ? "" : statusFilter}
              onValueChange={(v) => setStatusFilter(v || "todos")}
              options={[
                { value: "rascunho", label: "Rascunho" },
                { value: "processando", label: "Processando" },
                { value: "autorizada", label: "Autorizada" },
                { value: "rejeitada", label: "Rejeitada" },
                { value: "cancelada", label: "Cancelada" },
              ]}
              searchPlaceholder="Buscar status..."
              emptyText="Nenhum status encontrado."
              className="w-full sm:w-40"
            />
            <ComboboxFilter
              value={emitenteFilter === "todos" ? "" : emitenteFilter}
              onValueChange={(v) => setEmitenteFilter(v || "todos")}
              options={(emitentes || []).map((e: any) => ({
                value: e.id,
                label: `${e.inscricao?.nome || e.granja?.razao_social || "Sem nome"}${e.inscricao?.cpf_cnpj ? ` — ${formatCpfCnpj(e.inscricao.cpf_cnpj)}` : ""}`,
              }))}
              placeholder="Todos os emitentes"
              searchPlaceholder="Buscar emitente..."
              emptyText="Nenhum emitente encontrado."
              className="w-full sm:w-64"
            />
            <Button
              type="button"
              variant={somenteCce ? "default" : "outline"}
              onClick={() => setSomenteCce((v) => !v)}
              aria-pressed={somenteCce}
              className="w-full sm:w-auto"
            >
              Somente com CC-e
            </Button>

          </div>
          {canEdit && (
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" onClick={() => setIsFechamentoOpen(true)}>
                <FileText className="h-4 w-4 mr-2" />
                Fechamento do Mês
              </Button>
              <Button variant="outline" onClick={() => setIsContraNotaDialogOpen(true)}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Contra-Nota
              </Button>
              <Button onClick={() => navigate("/notas-fiscais/nova")}>
                <Plus className="h-4 w-4 mr-2" />
                Nova NF-e
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="text-sm text-muted-foreground">
            {filteredNotas.length} nota(s) encontrada(s)
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={expandAllGroups}>
              <ChevronsDown className="h-4 w-4 mr-1" />
              Expandir todos
            </Button>
            <Button variant="outline" size="sm" onClick={collapseAllGroups}>
              <ChevronsUp className="h-4 w-4 mr-1" />
              Recolher todos
            </Button>
          </div>
        </div>

        <div className="border rounded-lg overflow-hidden">
          {/* Mobile: cards com menu de ações completo */}
          <div className="sm:hidden">
            <NotasFiscaisMobileList
              grupos={grupos}
              collapsedGroups={collapsedGroups}
              toggleGroup={toggleGroup}
              canEdit={canEdit}
              getAcoes={getAcoesNota}
              formatCurrency={formatCurrency}
              formatStatusLabel={getStatusLabel}
              getStatusVariant={getStatusBadgeVariant}
              formatDataEmissao={formatDataEmissao}
            />
          </div>
          <div className="overflow-x-auto hidden sm:block">
            <Table className="min-w-[620px] table-fixed">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[78px] px-2">Nº / Série</TableHead>
                  <TableHead className="w-[160px] px-2">Destinatário</TableHead>
                  <TableHead className="hidden 2xl:table-cell w-[140px] px-2">Natureza Op.</TableHead>
                  <TableHead className="w-[100px] px-2">Data Emissão</TableHead>
                  <TableHead className="text-right hidden sm:table-cell w-[96px] px-2">Valor Total</TableHead>
                  <TableHead className="w-[94px] px-2">Status</TableHead>
                  {canEdit && <TableHead className="w-[148px] px-2 text-right">Ações</TableHead>}
                </TableRow>


              </TableHeader>
              <TableBody>
                {grupos.flatMap((grupo) => {
                  const totalCols = canEdit ? 7 : 6;
                  const isCollapsed = collapsedGroups.has(grupo.key);
                  const fmtBRL = (v: number) =>
                    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v || 0);

                  const rows: React.ReactNode[] = [
                    <TableRow key={`grp-${grupo.key}`} className="bg-muted/60 hover:bg-muted/60">
                      <TableCell colSpan={totalCols} className="py-2">
                        <button
                          type="button"
                          onClick={() => toggleGroup(grupo.key)}
                          aria-expanded={!isCollapsed}
                          title={isCollapsed ? "Expandir grupo" : "Recolher grupo"}
                          className="w-full text-left"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2">
                              {isCollapsed ? (
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                              )}
                              <div className="font-semibold uppercase">
                                {grupo.nome}
                                <span className="ml-2 text-xs font-normal text-muted-foreground font-mono">IE: {grupo.ie}</span>
                              </div>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {grupo.notas.length} nota(s) — Total: <span className="font-semibold text-foreground">{fmtBRL(grupo.total)}</span>
                            </div>
                          </div>
                        </button>
                      </TableCell>
                    </TableRow>,
                  ];

                  if (isCollapsed) return rows;

                  grupo.notas.forEach((nota: any) => {
                      rows.push(
                        <TableRow key={nota.id}>
                          <TableCell className="font-mono whitespace-nowrap px-2">
                            {nota.numero || "-"}
                            <span className="text-xs text-muted-foreground"> / {nota.serie || "-"}</span>
                            {notaTemCce(nota) && (
                              <Badge variant="outline" className="ml-1 px-1 py-0 text-[10px] border-primary text-primary" title={`${contarCce(nota.info_complementar)} Carta(s) de Correção`}>
                                CC-e{contarCce(nota.info_complementar) > 1 ? ` ${contarCce(nota.info_complementar)}` : ""}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="px-2">
                            <div className="min-w-0">
                              <div className="font-medium truncate" title={nota.dest_nome || undefined}>{nota.dest_nome || "-"}</div>
                              <div className="text-xs text-muted-foreground font-mono hidden sm:block truncate">{formatCpfCnpj(nota.dest_cpf_cnpj) || "-"}</div>
                            </div>
                          </TableCell>

                          <TableCell className="truncate hidden 2xl:table-cell px-2" title={nota.natureza_operacao}>{nota.natureza_operacao}</TableCell>
                          <TableCell className="whitespace-nowrap text-xs px-2">
                            {formatDataEmissao(nota.data_emissao, (nota as any).created_at)}
                          </TableCell>
                          <TableCell className="text-right font-medium text-xs hidden sm:table-cell whitespace-nowrap px-2">{formatCurrency(nota.total_nota)}</TableCell>

                          <TableCell className="px-2">

                            <Badge
                              variant={getStatusBadgeVariant(nota.status)}
                              title={
                                (nota.status === "cancelado" || nota.status === "cancelada")
                                  ? `Cancelada por ${(nota as any).cancelado_por_nome || "—"} em ${
                                      (nota as any).cancelado_em
                                        ? formatDateTimeSP((nota as any).cancelado_em)
                                        : "—"
                                    }\nMotivo: ${(nota as any).cancelado_motivo || nota.motivo_status || "—"}`
                                  : undefined
                              }
                            >
                              {getStatusLabel(nota.status)}
                            </Badge>
                            {nota.editando_por_nome && nota.editando_desde &&
                              Date.now() - new Date(nota.editando_desde).getTime() < 3 * 60 * 1000 && (
                                <div className="mt-1 flex items-center gap-1 text-[10px] leading-tight text-orange-600 dark:text-orange-400 max-w-[220px]">
                                  <Pencil className="h-3 w-3 shrink-0" />
                                  <span className="truncate" title={`Em edição por ${nota.editando_por_nome}`}>
                                    Em edição por {nota.editando_por_nome}
                                  </span>
                                </div>
                              )}
                            {(nota.status === "cancelado" || nota.status === "cancelada") && ((nota as any).cancelado_por_nome || (nota as any).cancelado_em) && (
                              <div className="mt-1 text-[10px] leading-tight text-muted-foreground max-w-[220px]">
                                <div>
                                  Por <span className="font-medium">{(nota as any).cancelado_por_nome || "—"}</span>
                                  {(nota as any).cancelado_em && (
                                    <> em {formatSP((nota as any).cancelado_em, "dd/MM/yy HH:mm")}</>
                                  )}
                                </div>
                                {((nota as any).cancelado_motivo || nota.motivo_status) && (
                                  <div className="truncate" title={(nota as any).cancelado_motivo || nota.motivo_status}>
                                    Motivo: {(nota as any).cancelado_motivo || nota.motivo_status}
                                  </div>
                                )}
                              </div>
                            )}
                          </TableCell>
                          {canEdit && (() => {
                            const acoes = getAcoesNota(nota);
                            const primarias = acoes.filter((a) => a.group === "primary");
                            const secundarias = acoes.filter((a) => a.group === "secondary");
                            const iconBtn = "h-7 w-7";
                            const iconSize = "h-3.5 w-3.5";
                            return (
                              <TableCell className="py-1 px-2">
                                <div className="flex flex-nowrap items-center justify-end gap-0.5">
                                  {primarias.map((acao) => {
                                    const Icon = acao.icon;
                                    return (
                                      <Button
                                        key={acao.key}
                                        variant="ghost"
                                        size="icon"
                                        className={`${iconBtn} ${acao.buttonClass ?? ""}`}
                                        onClick={acao.onClick}
                                        title={acao.label}
                                        disabled={acao.disabled}
                                      >
                                        <Icon className={iconSize} />
                                      </Button>
                                    );
                                  })}
                                  {secundarias.filter((a) => a.key === "excluir").map((acao) => {
                                    const Icon = acao.icon;
                                    return (
                                      <Button
                                        key={`direct-${acao.key}`}
                                        variant="ghost"
                                        size="icon"
                                        className={`${iconBtn} hidden lg:inline-flex text-destructive hover:text-destructive`}
                                        onClick={acao.onClick}
                                        title={acao.label}
                                        aria-label={acao.label}
                                      >
                                        <Icon className={iconSize} />
                                      </Button>
                                    );
                                  })}
                                  {secundarias.length > 0 && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className={`${iconBtn} text-muted-foreground`} title="Mais ações" aria-label="Mais ações">
                                          <MoreHorizontal className={iconSize} />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end" className="w-56 bg-popover">
                                        {secundarias.map((acao) => {
                                          const Icon = acao.icon;
                                          return (
                                            <DropdownMenuItem
                                              key={acao.key}
                                              onClick={acao.onClick}
                                              className={`${acao.destructive ? "text-destructive focus:text-destructive" : ""} ${acao.key === "excluir" ? "lg:hidden" : ""}`}
                                            >
                                              <Icon className={`h-4 w-4 mr-2 ${acao.iconClass ?? ""}`} /> {acao.label}
                                            </DropdownMenuItem>
                                          );
                                        })}
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>
                              </TableCell>
                            );
                          })()}

                        </TableRow>
                      );
                  });
                  return rows;
                })}
                {filteredNotas.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={canEdit ? 7 : 6} className="text-center py-8 text-muted-foreground">Nenhuma nota fiscal encontrada</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="px-4">
            <TablePagination paginaAtual={paginaAtual} totalPaginas={totalPaginas} totalRegistros={totalRegistros} setPaginaAtual={setPaginaAtual} gerarNumerosPaginas={gerarNumerosPaginas} />
          </div>
        </div>

        {/* Dialog de Confirmação de Exclusão */}
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={(o) => {
            setIsDeleteDialogOpen(o);
            if (!o) { setAlsoInutilizar(false); setInutJustificativa(""); }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir esta NF-e? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {selectedNota && (
              <div className="rounded-md border bg-muted/30 p-3 text-sm space-y-1">
                <div><span className="text-muted-foreground">Nº:</span> <span className="font-medium">{selectedNota.numero || "—"}{selectedNota.serie ? ` / Série ${selectedNota.serie}` : ""}</span></div>
                <div><span className="text-muted-foreground">Destinatário:</span> <span className="font-medium">{selectedNota.dest_nome || "—"}</span></div>
                <div><span className="text-muted-foreground">Valor:</span> <span className="font-medium">{formatCurrency(selectedNota.total_nota)}</span></div>
              </div>
            )}

            {selectedNota && !!selectedNota.numero && !isEmitenteCpf(selectedNota.emitente_id) && ["erro_autorizacao", "rejeitada", "rejeitado"].includes(selectedNota.status) && (
              <div className="space-y-3 rounded-md border border-amber-500/40 bg-amber-500/5 p-3">
                <div className="flex items-start gap-2">
                  <Checkbox
                    id="also-inut"
                    checked={alsoInutilizar}
                    onCheckedChange={(v) => setAlsoInutilizar(Boolean(v))}
                  />
                  <div className="space-y-1">
                    <Label htmlFor="also-inut" className="cursor-pointer">
                      Também inutilizar o número {selectedNota.numero} (série {selectedNota.serie ?? 1}) na SEFAZ
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Recomendado quando a rejeição foi definitiva (com protocolo). Evita gap de numeração em auditoria fiscal.
                    </p>
                  </div>
                </div>
                {alsoInutilizar && (
                  <div className="space-y-1">
                    <Label htmlFor="inut-just" className="text-xs">Justificativa (mín. 15 caracteres)</Label>
                    <Textarea
                      id="inut-just"
                      value={inutJustificativa}
                      onChange={(e) => setInutJustificativa(e.target.value)}
                      placeholder="Ex: NF-e rejeitada pela SEFAZ, inutilização da numeração"
                      rows={2}
                    />
                  </div>
                )}
              </div>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                disabled={focusNfe.isLoading || deleteNotaFiscal.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {alsoInutilizar ? "Inutilizar e Excluir" : "Excluir"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Dialog de Cancelamento */}
        <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Cancelar NF-e</DialogTitle>
              <DialogDescription>
                Informe a justificativa para o cancelamento (mínimo 15 caracteres).
                O cancelamento só pode ser feito em até 24h após a autorização.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="justificativa">Justificativa *</Label>
                <Textarea
                  id="justificativa"
                  value={justificativa}
                  onChange={(e) => setJustificativa(e.target.value)}
                  placeholder="Informe o motivo do cancelamento..."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  {justificativa.trim().length}/15 caracteres mínimos
                </p>

              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCancelDialogOpen(false)}>
                Voltar
              </Button>
              <Button
                variant="destructive"
                onClick={handleCancelar}
                disabled={justificativa.trim().length < 15 || focusNfe.isLoading}
              >
                Cancelar NF-e
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de Carta de Correção */}
        <Dialog open={isCartaCorrecaoDialogOpen} onOpenChange={setIsCartaCorrecaoDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Carta de Correção (CC-e)</DialogTitle>
              <DialogDescription>
                A carta de correção permite corrigir erros em dados da NF-e, exceto valores e impostos.
                Limite: 20 cartas por NF-e.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="correcao">Texto da Correção *</Label>
                <Textarea
                  id="correcao"
                  value={correcao}
                  onChange={(e) => setCorrecao(e.target.value)}
                  placeholder="Descreva a correção a ser feita..."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  {correcao.length}/15 caracteres mínimos
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCartaCorrecaoDialogOpen(false)}>
                Voltar
              </Button>
              <Button
                onClick={handleCartaCorrecao}
                disabled={correcao.length < 15 || focusNfe.isLoading}
              >
                Emitir CC-e
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de Retorno SEFAZ da CC-e */}
        <Dialog open={!!cceResult?.open} onOpenChange={(o) => setCceResult(o ? cceResult : null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Retorno SEFAZ - Carta de Correção</DialogTitle>
              <DialogDescription>
                NF-e nº {cceResult?.nota?.numero ?? "-"} · Série {cceResult?.nota?.serie ?? "-"}
              </DialogDescription>
            </DialogHeader>
            {cceResult?.data && (
              <div className="space-y-2 text-sm">
                <div className="grid grid-cols-[160px_1fr] gap-2">
                  <span className="text-muted-foreground">Status:</span>
                  <span className="font-medium">{cceResult.data.status ?? "-"}</span>
                  <span className="text-muted-foreground">Nº Sequência CC-e:</span>
                  <span className="font-medium">{cceResult.data.numero_carta_correcao ?? cceResult.data.sequencia_evento ?? "-"}</span>
                  <span className="text-muted-foreground">Protocolo:</span>
                  <span className="font-mono">{cceResult.data.numero_protocolo ?? cceResult.data.protocolo ?? "-"}</span>
                  <span className="text-muted-foreground">Data do Evento:</span>
                  <span>{cceResult.data.data_evento ? new Date(cceResult.data.data_evento).toLocaleString("pt-BR") : "-"}</span>
                  <span className="text-muted-foreground">Mensagem SEFAZ:</span>
                  <span>{cceResult.data.mensagem_sefaz ?? cceResult.data.motivo ?? "-"}</span>
                  <span className="text-muted-foreground">Ambiente:</span>
                  <span>{cceResult.data.ambiente ?? "-"}</span>
                </div>
                <div className="pt-2 border-t">
                  <p className="text-xs text-muted-foreground mb-2">Texto da correção enviado:</p>
                  <p className="text-sm p-2 bg-muted rounded whitespace-pre-wrap">{cceResult.data.correcao ?? "-"}</p>
                </div>
              </div>
            )}
            <DialogFooter className="gap-2">
              {cceResult?.nota && (
                <>
                  <Button variant="outline" onClick={() => handleDownload(cceResult.nota, "cce_pdf")}>
                    <Download className="h-4 w-4 mr-2" /> PDF CC-e
                  </Button>
                  <Button variant="outline" onClick={() => handleDownload(cceResult.nota, "cce_xml")}>
                    <FileText className="h-4 w-4 mr-2" /> XML CC-e
                  </Button>
                </>
              )}
              <Button onClick={() => setCceResult(null)}>Fechar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>


        <ContraNotaDialog
          open={isContraNotaDialogOpen}
          onOpenChange={setIsContraNotaDialogOpen}
          onSelect={handleContraNotaSelect}
        />
        {/* Dialog de Envio por Email */}
        <EnviarEmailNfeDialog
          open={isEnviarEmailDialogOpen}
          onOpenChange={setIsEnviarEmailDialogOpen}
          nota={selectedNota}
        />
        <EnviarWhatsappNfeDialog
          open={isWhatsappDialogOpen}
          onOpenChange={setIsWhatsappDialogOpen}
          nota={selectedNota}
          emitenteNome={(() => { const e: any = emitentes.find((x: any) => x.id === selectedNota?.emitente_id); return e?.inscricao?.nome || e?.granja?.razao_social || null; })()}
        />
        <FechamentoMensalContadorDialog
          open={isFechamentoOpen}
          onOpenChange={setIsFechamentoOpen}
          emitentes={emitentes as any}
        />

        {/* Dialog de Inutilização de Numeração */}
        <Dialog open={isInutilizarDialogOpen} onOpenChange={setIsInutilizarDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Inutilizar Numeração de NF-e</DialogTitle>
              <DialogDescription>
                Inutiliza uma faixa de numeração não utilizada na SEFAZ. Use quando houver
                quebra de sequência (números pulados). Operação irreversível.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Emitente *</Label>
                <Select value={inutForm.emitenteId} onValueChange={(v) => setInutForm({ ...inutForm, emitenteId: v })}>
                  <SelectTrigger><SelectValue placeholder="Selecione o emitente" /></SelectTrigger>
                  <SelectContent>
                    {emitentes.map((e: any) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.inscricao?.nome || e.granja?.razao_social} - Série {e.serie_nfe} (Atual: {e.numero_atual_nfe})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-2">
                  <Label>Série *</Label>
                  <Input type="number" value={inutForm.serie} onChange={(e) => setInutForm({ ...inutForm, serie: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Nº Inicial *</Label>
                  <Input type="number" value={inutForm.numeroInicial} onChange={(e) => setInutForm({ ...inutForm, numeroInicial: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Nº Final *</Label>
                  <Input type="number" value={inutForm.numeroFinal} onChange={(e) => setInutForm({ ...inutForm, numeroFinal: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Justificativa *</Label>
                <Textarea
                  value={inutForm.justificativa}
                  onChange={(e) => setInutForm({ ...inutForm, justificativa: e.target.value })}
                  placeholder="Motivo da inutilização (mínimo 15 caracteres)..."
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">{inutForm.justificativa.length}/15 caracteres mínimos</p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsInutilizarDialogOpen(false)}>Voltar</Button>
              <Button
                variant="destructive"
                disabled={
                  !inutForm.emitenteId ||
                  !inutForm.serie ||
                  !inutForm.numeroInicial ||
                  !inutForm.numeroFinal ||
                  inutForm.justificativa.length < 15 ||
                  focusNfe.isLoading
                }
                onClick={async () => {
                  const res = await focusNfe.inutilizarNumeracao({
                    emitenteId: inutForm.emitenteId,
                    serie: inutForm.serie,
                    numeroInicial: inutForm.numeroInicial,
                    numeroFinal: inutForm.numeroFinal,
                    justificativa: inutForm.justificativa,
                  });
                  if (res?.success) {
                    setIsInutilizarDialogOpen(false);
                    setInutForm({ emitenteId: "", serie: "1", numeroInicial: "", numeroFinal: "", justificativa: "" });
                  }
                }}
              >
                Inutilizar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog de Motivo da Rejeição */}
        <Dialog open={motivoDialog.open} onOpenChange={(open) => setMotivoDialog((prev) => ({ ...prev, open }))}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-destructive" />
                {motivoDialog.titulo}
              </DialogTitle>
              <DialogDescription>Detalhes retornados pela SEFAZ / provedor fiscal</DialogDescription>
            </DialogHeader>
            <div className="rounded-md bg-muted p-4 text-sm whitespace-pre-wrap break-words">
              {motivoDialog.mensagem}
            </div>
            <DetalhesErrosSefaz erros={motivoDialog.erros} defaultAberto />
            <DialogFooter>
              <Button variant="outline" onClick={() => setMotivoDialog({ open: false, titulo: "", mensagem: "", erros: [] })}>Fechar</Button>
            </DialogFooter>
          </DialogContent>

        </Dialog>

        {/* Dialog de Visualização da DANFE */}
        <Dialog open={danfePreview.open} onOpenChange={(open) => { if (!open) closeDanfePreview(); }}>
          <DialogContent className="max-w-6xl w-[95vw] h-[92vh] flex flex-col p-0 gap-0">
            <DialogHeader className="px-4 py-3 border-b flex-row items-center justify-between space-y-0">
              <DialogTitle className="text-base truncate flex items-center gap-2">
                <FileSearch className="h-5 w-5 text-primary" />
                {danfePreview.titulo}
              </DialogTitle>
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" variant="outline" onClick={handleImprimirDanfe} disabled={!danfePreview.downloadUrl}>
                  <FileText className="h-4 w-4 mr-1" /> Imprimir
                </Button>
                {danfePreview.downloadUrl && (
                  <Button size="sm" asChild>
                    <a href={danfePreview.downloadUrl} download={danfePreview.filename}>
                      <Download className="h-4 w-4 mr-1" /> Baixar PDF
                    </a>
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={closeDanfePreview}>
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            </DialogHeader>
            <div className="flex-1 min-h-0 overflow-hidden bg-muted/30">
              {danfePreview.loading || !danfePreview.pdfData ? (
                <div className="flex items-center justify-center h-full">
                  <Spinner />
                </div>
              ) : (
                <DanfePdfViewer
                  pdfData={danfePreview.pdfData}
                  downloadUrl={danfePreview.downloadUrl}
                  filename={danfePreview.filename}
                />

              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
