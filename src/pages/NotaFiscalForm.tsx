import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/AppLayout";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { ChevronsUpDown } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { ArrowLeft, FileText, AlertCircle, Plus, Pencil, Trash2, Save, Send, Loader2, CheckCircle2, XCircle, Download, Check, ChevronRight, ChevronLeft, Package, Truck, CreditCard, FileEdit, User, Building2, Calculator, Banknote, Link2, RefreshCw } from "lucide-react";
import { useNotasFiscais, useNotaFiscalItens, NotaFiscalInsert, NotaFiscalItemInsert } from "@/hooks/useNotasFiscais";
import { useCfops } from "@/hooks/useCfops";
import { useSafras } from "@/hooks/useSafras";
import { useEmitentesNfe } from "@/hooks/useEmitentesNfe";
import { useInscricoesSocio } from "@/hooks/useInscricoesSocio";
import { useInscricoesCompletas } from "@/hooks/useInscricoesCompletas";
import { useClientesFornecedores } from "@/hooks/useClientesFornecedores";
import { useProdutores } from "@/hooks/useProdutores";
import { useProdutos } from "@/hooks/useProdutos";
import { useUnidadesMedida } from "@/hooks/useUnidadesMedida";
import { useTransportadoras } from "@/hooks/useTransportadoras";
import { useAuth } from "@/contexts/AuthContext";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { vincularNfeAutorizada } from "@/lib/nfeVinculo";
import { useFocusNfe } from "@/hooks/useFocusNfe";
import { ValidacaoIbsCbsDialog } from "@/components/notas-fiscais/ValidacaoIbsCbsDialog";
import { DetalhesErrosSefaz } from "@/components/notas-fiscais/DetalhesErrosSefaz";
import { useFocusNfeVerificarEmpresa } from "@/hooks/useFocusNfeVerificarEmpresa";
import { useNotaFiscalLock } from "@/hooks/useNotaFiscalLock";
import type { NotaFiscalData, NotaFiscalItemData } from "@/lib/focusNfeMapper";
import { CurrencyInput, formatBrazilianNumber } from "@/components/ui/currency-input";
import { QuantityInput, formatBrazilianQuantity } from "@/components/ui/quantity-input";
import { cn } from "@/lib/utils";
import { formatSP, formatDateTimeSP } from "@/lib/datetime";
import { ComboboxFilter } from "@/components/ui/combobox-filter";
import { calculateTaxes, type TaxCalculatorInput } from "@/lib/taxCalculator";
import { getClassificacoesPorCst } from "@/lib/classificacaoTributaria";
import { CST_IBS_CBS, CST_IS, cstIbsCbsTemTributacao } from "@/lib/cstReformaTributaria";
import { CST_PIS_COFINS, CST_IPI, getCstIcmsOptions } from "@/lib/cstTabelas";
import { useNotasFiscaisDuplicatas } from "@/hooks/useNotasFiscaisDuplicatas";
import { useNotasReferenciadas, useCreateNotaReferenciada, useDeleteNotaReferenciada, useUpdateNotaReferenciada } from "@/hooks/useNotasReferenciadas";
import { NotaReferenciadaForm, NotaReferenciadaTemp, NotaReferenciadaEdit } from "@/components/deposito/NotaReferenciadaForm";
import type { ContraNotaData } from "@/components/notas-fiscais/ContraNotaDialog";
import { confirmarExclusao } from '@/components/ui/confirm-dialog-provider';
const OPERACOES = [
  { value: 0, label: "Entrada" },
  { value: 1, label: "Saída" },
];

const FINALIDADES = [
  { value: 1, label: "Normal" },
  { value: 2, label: "Complementar" },
  { value: 3, label: "Ajuste" },
  { value: 4, label: "Devolução" },
];

const MODALIDADES_FRETE = [
  { value: 0, label: "Por conta do emitente" },
  { value: 1, label: "Por conta do destinatário" },
  { value: 2, label: "Por conta de terceiros" },
  { value: 9, label: "Sem frete" },
];

const FORMAS_PAGAMENTO = [
  { value: 0, label: "À vista" },
  { value: 1, label: "A prazo" },
];

const TIPOS_PAGAMENTO = [
  { value: "01", label: "Dinheiro" },
  { value: "02", label: "Cheque" },
  { value: "03", label: "Cartão de Crédito" },
  { value: "04", label: "Cartão de Débito" },
  { value: "05", label: "Crédito Loja" },
  { value: "10", label: "Vale Alimentação" },
  { value: "11", label: "Vale Refeição" },
  { value: "12", label: "Vale Presente" },
  { value: "13", label: "Vale Combustível" },
  { value: "14", label: "Duplicata Mercantil" },
  { value: "15", label: "Boleto Bancário" },
  { value: "16", label: "Depósito Bancário" },
  { value: "17", label: "PIX" },
  { value: "18", label: "Transferência bancária" },
  { value: "90", label: "Sem Pagamento" },
  { value: "99", label: "Outros" },
];

const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
];

// Tipos de pessoa conforme NT 2025.002
const TIPOS_PESSOA = [
  { value: "0", label: "Pessoa Física", docLabel: "CPF" },
  { value: "1", label: "Pessoa Jurídica", docLabel: "CNPJ" },
  { value: "2", label: "Produtor Rural", docLabel: "CPF" },
  { value: "3", label: "Estrangeiro", docLabel: "ID Estrangeiro" },
];

const TABS = [
  { id: "emitente", label: "Emitente", icon: Building2 },
  { id: "operacao", label: "Operação", icon: FileEdit },
  { id: "destinatario", label: "Destinatário", icon: User },
  { id: "itens", label: "Itens", icon: Package },
  { id: "referencias", label: "Referenciadas", icon: Link2 },
  { id: "transporte", label: "Transporte", icon: Truck },
  { id: "cobranca", label: "Cobrança", icon: Banknote },
  { id: "pagamento", label: "Pagamento", icon: CreditCard },
  { id: "dados_nota", label: "Dados da Nota", icon: FileText },
];

type EmissionStep = "idle" | "validating" | "mapping" | "sending" | "processing" | "success" | "error";

interface EmissionStatus {
  step: EmissionStep;
  message: string;
  progress: number;
  details?: string;
}

const formatCurrency = (value: number | null) => {
  if (!value) return "R$ 0,00";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

// Converte um timestamp do banco para o formato do input datetime-local
// (horário de Brasília), usado no campo Data/Hora de Saída.
const paraDatetimeLocalSP = (valor: string | null | undefined): string => {
  if (!valor) return "";
  return formatSP(valor, "yyyy-MM-dd'T'HH:mm") || "";
};

// Converte o valor do input datetime-local (horário de Brasília) para ISO com
// fuso -03:00, formato aceito pelo banco e pelos provedores de NF-e.
const datetimeLocalParaIso = (valor: string | null | undefined): string | null => {
  if (!valor) return null;
  const limpo = valor.trim();
  if (!limpo) return null;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(limpo)) return `${limpo}:00-03:00`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(limpo)) return `${limpo}-03:00`;
  return limpo;
};

// Monta o valor do input datetime-local da Data de Emissão a partir da nota.
// Quando o banco guarda só a data (meia-noite), completa o horário com a data
// de autorização (ou, na falta dela, com a criação do registro / hora atual).
const dataEmissaoParaInput = (
  nota:
    | {
        data_emissao?: string | null;
        data_autorizacao?: string | null;
        created_at?: string | null;
      }
    | null
    | undefined,
): string => {
  if (!nota?.data_emissao) return "";
  const raw = nota.data_emissao;
  const semHora =
    !raw.includes("T") ||
    /T00:00:00(\.0+)?(Z|[+-]00:?00)?$/.test(raw);
  if (!semHora) return formatSP(raw, "yyyy-MM-dd'T'HH:mm") || "";
  const dataPart = raw.slice(0, 10);
  const fonteHora = nota.data_autorizacao || nota.created_at;
  const hora = fonteHora ? formatSP(fonteHora, "HH:mm") : formatSP(new Date(), "HH:mm");
  return `${dataPart}T${hora}`;
};

export default function NotaFiscalForm() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const isEditing = !!id;
  const contraNotaData = useMemo<ContraNotaData | undefined>(() => {
    const fromState = (location.state as any)?.contraNotaData as ContraNotaData | undefined;
    if (fromState) {
      try { sessionStorage.setItem("pendingContraNota", JSON.stringify(fromState)); } catch {}
      return fromState;
    }
    try {
      const raw = sessionStorage.getItem("pendingContraNota");
      return raw ? (JSON.parse(raw) as ContraNotaData) : undefined;
    } catch { return undefined; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { notasFiscais, createNotaFiscal, updateNotaFiscal, isLoading: isLoadingNotas } = useNotasFiscais();
  const { itens, createItem, updateItem, deleteItem, isLoading: isLoadingItens } = useNotaFiscalItens(id || null);
  const { cfops } = useCfops();
  const { data: safras = [], isLoading: carregandoSafras, error: erroSafras } = useSafras();
  const { emitentes } = useEmitentesNfe();
  const inscricoesSocioQuery = useInscricoesSocio();
  const inscricoesSocio = inscricoesSocioQuery.data || [];
  const { data: inscricoesCompletas = [] } = useInscricoesCompletas();
  const clientesQuery = useClientesFornecedores();
  const clientesFornecedores = clientesQuery.data || [];
  const produtoresQuery = useProdutores();
  const produtores = produtoresQuery.data || [];
  const produtosQuery = useProdutos();
  const produtos = produtosQuery.data || [];
  const unidadesQuery = useUnidadesMedida();
  const unidadesMedida = unidadesQuery.data || [];
  const { transportadoras } = useTransportadoras();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const focusNfe = useFocusNfe();
  const verificarEmpresa = useFocusNfeVerificarEmpresa();
  const { duplicatas, createDuplicata, updateDuplicata, deleteDuplicata } = useNotasFiscaisDuplicatas(id || null);
  const { data: notasReferenciadas = [], isLoading: isLoadingReferencias } = useNotasReferenciadas(id);
  const createNotaReferenciada = useCreateNotaReferenciada();
  const deleteNotaReferenciada = useDeleteNotaReferenciada();
  const updateNotaReferenciada = useUpdateNotaReferenciada();

  const [currentTab, setCurrentTab] = useState("emitente");
  const [isItemDialogOpen, setIsItemDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [impostosEditadosManualmente, setImpostosEditadosManualmente] = useState(false);
  const [produtoPopoverOpen, setProdutoPopoverOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEmitting, setIsEmitting] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [isEmissionDialogOpen, setIsEmissionDialogOpen] = useState(false);
  const [emissionStatus, setEmissionStatus] = useState<EmissionStatus>({
    step: "idle",
    message: "",
    progress: 0,
  });
  const [novaDuplicata, setNovaDuplicata] = useState({
    numero: "",
    data_vencimento: "",
    valor: 0,
  });
  const [isNotaReferenciadaDialogOpen, setIsNotaReferenciadaDialogOpen] = useState(false);
  const [editingNotaReferenciada, setEditingNotaReferenciada] = useState<(NotaReferenciadaTemp & { id: string }) | null>(null);
  const [pendingContraNotaItems, setPendingContraNotaItems] = useState<ContraNotaData["itens"] | null>(
    contraNotaData?.itens?.length ? contraNotaData.itens : null
  );
  const [pendingContraNotaChave, setPendingContraNotaChave] = useState<string | null>(
    contraNotaData?.chaveAcesso || null
  );

  const existingNota = isEditing ? notasFiscais.find((n) => n.id === id) : null;

  // Bloqueio de edição concorrente: garante que dois operadores não editem a
  // mesma nota ao mesmo tempo e traz o status ATUAL do banco (a lista em cache
  // pode estar desatualizada — foi assim que uma nota autorizada voltou para
  // rascunho quando outro operador salvou por cima).
  const notaId = id ?? null;
  const lock = useNotaFiscalLock(notaId, isEditing);
  const statusAtualBanco = lock.statusAtual;
  const statusEfetivo = (statusAtualBanco || existingNota?.status || "").toLowerCase();
  const bloqueadoPorOutro = !!notaId && !lock.carregando && !!lock.bloqueadoPorNome && !lock.bloqueadoPorMim;

  // Verificar se a nota está autorizada (readonly mode)
  const isAuthorized = statusEfetivo === "autorizada" || statusEfetivo === "autorizado";
  const isCancelled = statusEfetivo === "cancelada" || statusEfetivo === "cancelado";
  const isReadOnly = isAuthorized || isCancelled || bloqueadoPorOutro;

  // Se o banco já mostra a nota como autorizada/cancelada e a lista em cache
  // ainda diz "rascunho", recarrega a lista para a tela e o menu ficarem certos.
  useEffect(() => {
    if (!statusAtualBanco || !existingNota) return;
    const cache = (existingNota.status || "").toLowerCase();
    const banco = statusAtualBanco.toLowerCase();
    const normaliza = (s: string) => (s === "autorizado" ? "autorizada" : s === "cancelado" ? "cancelada" : s);
    if (normaliza(cache) !== normaliza(banco)) {
      queryClient.invalidateQueries({ queryKey: ["notas-fiscais"] });
    }
  }, [statusAtualBanco, existingNota, queryClient]);

  const [formData, setFormData] = useState({
    emitente_id: "",
    granja_id: "",
    safra_id: "",
    inscricao_produtor_id: "",
    cliente_fornecedor_id: "",
    data_emissao: formatSP(new Date(), "yyyy-MM-dd'T'HH:mm"),
    data_saida_entrada: "",
    operacao: contraNotaData?.operacao ?? 1,
    natureza_operacao: contraNotaData?.natureza_operacao ?? "",
    finalidade: contraNotaData?.finalidade ?? 1,
    cfop_id: "",
    dest_tipo: contraNotaData?.dest_tipo ?? "1",
    dest_cpf_cnpj: contraNotaData?.dest_cpf_cnpj ?? "",
    dest_nome: contraNotaData?.dest_nome ?? "",
    dest_ie: contraNotaData?.dest_ie ?? "",
    dest_email: contraNotaData?.dest_email ?? "",
    dest_telefone: "",
    dest_logradouro: contraNotaData?.dest_logradouro ?? "",
    dest_numero: contraNotaData?.dest_numero ?? "",
    dest_complemento: contraNotaData?.dest_complemento ?? "",
    dest_bairro: contraNotaData?.dest_bairro ?? "",
    dest_cidade: contraNotaData?.dest_cidade ?? "",
    dest_uf: contraNotaData?.dest_uf ?? "",
    dest_cep: contraNotaData?.dest_cep ?? "",
    ind_consumidor_final: 0,
    ind_presenca: 9,
    modalidade_frete: 9,
    forma_pagamento: 0,
    tipo_pagamento: "90",
    info_complementar: "",
    observacoes: "",
    transp_nome: "",
    transp_cpf_cnpj: "",
    transp_ie: "",
    transp_endereco: "",
    transp_cidade: "",
    transp_uf: "",
    veiculo_placa: "",
    veiculo_uf: "",
    veiculo_rntc: "",
    volumes_quantidade: null as number | null,
    volumes_especie: "",
    volumes_marca: "",
    volumes_numeracao: "",
    volumes_peso_bruto: null as number | null,
    volumes_peso_liquido: null as number | null,
  });

  const [itemFormData, setItemFormData] = useState<Partial<NotaFiscalItemInsert>>({
    produto_id: "",
    codigo: "",
    descricao: "",
    ncm: "",
    cfop: "",
    unidade: "",
    quantidade: 1,
    valor_unitario: 0,
    valor_total: 0,
    valor_desconto: 0,
    origem: 0,
    cst_icms: "00",
    aliq_icms: 0,
    cst_pis: "01",
    aliq_pis: 1.65,
    cst_cofins: "01",
    aliq_cofins: 7.6,
    // Reforma Tributária (NT 2025.002)
    cst_ibs: "000",
    aliq_ibs: 0,
    cst_cbs: "000",
    aliq_cbs: 0,
    cst_is: "000",
    aliq_is: 0,
    cclass_trib_ibs: "",
    cclass_trib_cbs: "",
  });

  // Resolver emitente pela inscrição do produtor/sócio (vinculado por CPF/CNPJ).
  // Fallback: emitente_id já salvo na nota (ex.: notas de entrada criadas automaticamente).
  const selectedInscricao = inscricoesSocio.find((i) => i.id === formData.inscricao_produtor_id);
  const emitenteFromInscricao = selectedInscricao?.emitente_id
    ? emitentes.find((e) => e.id === selectedInscricao.emitente_id)
    : null;
  const emitenteFromId = formData.emitente_id
    ? emitentes.find((e) => e.id === formData.emitente_id)
    : null;
  const autoEmitente = emitenteFromInscricao || emitenteFromId;

  // Transporte: a SEFAZ rejeita a NF-e quando há placa sem UF (Rejeição 574)
  const placaSemUf = !!(formData.veiculo_placa || "").trim() && !((formData as any).veiculo_uf || "").trim();



  // Tab progress calculation
  const getTabProgress = () => ({
    emitente: !!formData.inscricao_produtor_id && !!autoEmitente,
    operacao: !!formData.natureza_operacao && !!formData.cfop_id && !!formData.data_emissao,
    destinatario: !!formData.dest_cpf_cnpj && !!formData.dest_nome && !!formData.dest_cidade,
    itens: itens.length > 0,
    referencias: true, // Notas referenciadas são opcionais (apenas obrigatórias para certas operações)
    transporte: true,
    cobranca: true,
    pagamento: true,
    dados_nota: true,
  });

  const tabProgress = getTabProgress();
  const completedTabs = Object.values(tabProgress).filter(Boolean).length;
  const totalTabs = TABS.length;
  const overallProgress = Math.round((completedTabs / totalTabs) * 100);

  // Normalizar dest_tipo de valores legados para o novo formato (NT 2025.002)
  const normalizeDestTipo = (tipo: string | null | undefined): string => {
    if (!tipo) return "1"; // Default: Pessoa Jurídica
    // Se já é um valor válido (0, 1, 2, 3), retorna ele
    if (["0", "1", "2", "3"].includes(tipo)) return tipo;
    // Converter valores legados
    if (tipo === "juridica" || tipo === "PJ" || tipo === "pj") return "1";
    if (tipo === "fisica" || tipo === "PF" || tipo === "pf") return "0";
    // Default para outros casos
    return "1";
  };

  // Load existing nota data
  useEffect(() => {
    if (existingNota) {
      setFormData({
        emitente_id: existingNota.emitente_id || "",
        granja_id: existingNota.granja_id || "",
        safra_id: existingNota.safra_id || "",
        inscricao_produtor_id: existingNota.inscricao_produtor_id || "",
        cliente_fornecedor_id: existingNota.cliente_fornecedor_id || "",
        data_emissao: dataEmissaoParaInput(existingNota as any),
        data_saida_entrada: paraDatetimeLocalSP(existingNota.data_saida_entrada),
        operacao: existingNota.operacao ?? 1,
        natureza_operacao: existingNota.natureza_operacao || "",
        finalidade: existingNota.finalidade ?? 1,
        cfop_id: existingNota.cfop_id || "",
        dest_tipo: normalizeDestTipo(existingNota.dest_tipo),
        dest_cpf_cnpj: existingNota.dest_cpf_cnpj || "",
        dest_nome: existingNota.dest_nome || "",
        dest_ie: existingNota.dest_ie || "",
        dest_email: existingNota.dest_email || "",
        dest_telefone: existingNota.dest_telefone || "",
        dest_logradouro: existingNota.dest_logradouro || "",
        dest_numero: existingNota.dest_numero || "",
        dest_complemento: existingNota.dest_complemento || "",
        dest_bairro: existingNota.dest_bairro || "",
        dest_cidade: existingNota.dest_cidade || "",
        dest_uf: existingNota.dest_uf || "",
        dest_cep: existingNota.dest_cep || "",
        ind_consumidor_final: existingNota.ind_consumidor_final || 0,
        ind_presenca: existingNota.ind_presenca || 9,
        modalidade_frete: existingNota.modalidade_frete ?? 9,
        forma_pagamento: existingNota.forma_pagamento || 0,
        tipo_pagamento: existingNota.tipo_pagamento || "90",
        info_complementar: existingNota.info_complementar || "",
        observacoes: existingNota.observacoes || "",
        transp_nome: existingNota.transp_nome || "",
        transp_cpf_cnpj: existingNota.transp_cpf_cnpj || "",
        transp_ie: existingNota.transp_ie || "",
        transp_endereco: existingNota.transp_endereco || "",
        transp_cidade: existingNota.transp_cidade || "",
        transp_uf: existingNota.transp_uf || "",
        veiculo_placa: existingNota.veiculo_placa || "",
        veiculo_uf: existingNota.veiculo_uf || "",
        veiculo_rntc: existingNota.veiculo_rntc || "",
        volumes_quantidade: existingNota.volumes_quantidade,
        volumes_especie: existingNota.volumes_especie || "",
        volumes_marca: existingNota.volumes_marca || "",
        volumes_numeracao: existingNota.volumes_numeracao || "",
        volumes_peso_bruto: existingNota.volumes_peso_bruto,
        volumes_peso_liquido: existingNota.volumes_peso_liquido,
      });
    }
  }, [existingNota]);

  // Apply contra-nota data from navigation state
  useEffect(() => {
    if (contraNotaData && !isEditing) {
      setFormData((prev) => ({
        ...prev,
        operacao: contraNotaData.operacao,
        finalidade: contraNotaData.finalidade,
        natureza_operacao: contraNotaData.natureza_operacao,
        dest_tipo: contraNotaData.dest_tipo,
        dest_cpf_cnpj: contraNotaData.dest_cpf_cnpj,
        dest_nome: contraNotaData.dest_nome,
        dest_ie: contraNotaData.dest_ie,
        dest_email: contraNotaData.dest_email || "",
        dest_logradouro: contraNotaData.dest_logradouro,
        dest_numero: contraNotaData.dest_numero,
        dest_complemento: contraNotaData.dest_complemento,
        dest_bairro: contraNotaData.dest_bairro,
        dest_cidade: contraNotaData.dest_cidade,
        dest_uf: contraNotaData.dest_uf,
        dest_cep: contraNotaData.dest_cep,
      }));
      // Clear the state so it doesn't re-apply
      window.history.replaceState({}, document.title);
    }
  }, [contraNotaData, isEditing]);

  // After draft is saved and we have an ID, create pending contra-nota items and reference
  useEffect(() => {
    if (!id || !isEditing) return;
    
    const createPendingItems = async () => {
      if (pendingContraNotaItems && pendingContraNotaItems.length > 0) {
        const itemsToCreate = [...pendingContraNotaItems];
        setPendingContraNotaItems(null);
        
        for (let i = 0; i < itemsToCreate.length; i++) {
          const item = itemsToCreate[i];
          try {
            await createItem.mutateAsync({
              nota_fiscal_id: id,
              numero_item: i + 1,
              produto_id: null,
              codigo: item.codigo,
              descricao: item.descricao,
              ncm: item.ncm,
              cfop: item.cfop,
              unidade: item.unidade,
              quantidade: item.quantidade,
              valor_unitario: item.valor_unitario,
              valor_total: item.valor_total,
              valor_desconto: item.valor_desconto,
              origem: 0,
              cst_icms: item.cst_icms,
              base_icms: item.base_icms,
              aliq_icms: item.aliq_icms,
              valor_icms: item.valor_icms,
              cst_pis: item.cst_pis,
              base_pis: item.base_pis,
              aliq_pis: item.aliq_pis,
              valor_pis: item.valor_pis,
              cst_cofins: item.cst_cofins,
              base_cofins: item.base_cofins,
              aliq_cofins: item.aliq_cofins,
              valor_cofins: item.valor_cofins,
              cst_ipi: item.cst_ipi,
              base_ipi: item.base_ipi,
              aliq_ipi: item.aliq_ipi,
              valor_ipi: item.valor_ipi,
              cst_ibs: null,
              base_ibs: null,
              aliq_ibs: null,
              valor_ibs: null,
              cclass_trib_ibs: null,
              cst_cbs: null,
              base_cbs: null,
              aliq_cbs: null,
              valor_cbs: null,
              cclass_trib_cbs: null,
              cst_is: null,
              base_is: null,
              aliq_is: null,
              valor_is: null,
              info_adicional: null,
            });
          } catch (err) {
            console.error("Erro ao criar item contra-nota:", err);
          }
        }
        toast.success(`${itemsToCreate.length} item(ns) adicionados da nota referenciada`);
      }

      if (pendingContraNotaChave) {
        const chave = pendingContraNotaChave;
        setPendingContraNotaChave(null);
        try {
          await createNotaReferenciada.mutateAsync({
            nota_fiscal_id: id,
            tipo: "nfe",
            chave_nfe: chave,
            nfp_uf: null,
            nfp_aamm: null,
            nfp_cnpj: null,
            nfp_cpf: null,
            nfp_ie: null,
            nfp_modelo: null,
            nfp_serie: null,
            nfp_numero: null,
          });
        } catch (err) {
          console.error("Erro ao criar nota referenciada:", err);
        }
      }

      try { sessionStorage.removeItem("pendingContraNota"); } catch {}
    };

    createPendingItems();
  }, [id, isEditing]);

  useEffect(() => {
    if (formData.cfop_id) {
      const cfop = cfops.find((c) => c.id === formData.cfop_id);
      if (cfop?.natureza_operacao && !formData.natureza_operacao) {
        setFormData((prev) => ({
          ...prev,
          natureza_operacao: cfop.natureza_operacao || "",
        }));
      }
    }
  }, [formData.cfop_id, cfops]);

  // Auto-fill emitente_id e granja_id a partir da inscrição selecionada (vínculo por inscricao.emitente_id)
  useEffect(() => {
    if (formData.inscricao_produtor_id) {
      const inscricao = inscricoesSocio.find((i) => i.id === formData.inscricao_produtor_id);
      if (inscricao) {
        setFormData((prev) => ({
          ...prev,
          granja_id: inscricao.granja_id || prev.granja_id || "",
          emitente_id: inscricao.emitente_id || "",
        }));
      }
    }
  }, [formData.inscricao_produtor_id, inscricoesSocio]);

  // Calculate item total
  useEffect(() => {
    const total = (itemFormData.quantidade || 0) * (itemFormData.valor_unitario || 0);
    setItemFormData((prev) => ({
      ...prev,
      valor_total: total - (prev.valor_desconto || 0),
    }));
  }, [itemFormData.quantidade, itemFormData.valor_unitario, itemFormData.valor_desconto]);

  // Auto-fill item data from product
  const handleProductSelect = (produtoId: string) => {
    const produto = produtos.find((p) => p.id === produtoId);
    if (produto) {
      const unidade = unidadesMedida.find((u) => u.id === produto.unidade_medida_id);
      // Reforma Tributária: o cadastro do produto é a classificação fiscal do item.
      // Se o produto tem CST/cClassTrib/alíquota de IBS/CBS, eles devem vir para o item
      // (antes o padrão do emitente "000" sobrescrevia e o IBS/CBS não era puxado).
      const cstIbsProduto = produto.cst_ibs || (produto.cclass_trib_ibs ? produto.cclass_trib_ibs.slice(0, 3) : null);
      const cstCbsProduto = produto.cst_cbs || (produto.cclass_trib_cbs ? produto.cclass_trib_cbs.slice(0, 3) : null);
      setItemFormData((prev) => ({
        ...prev,
        produto_id: produtoId,
        codigo: produto.codigo || "",
        descricao: produto.nome,
        ncm: produto.ncm || "",
        unidade: unidade?.sigla || unidade?.codigo || "UN",
        valor_unitario: produto.preco_venda || produto.preco_custo || 0,
        ...(cstIbsProduto ? { cst_ibs: cstIbsProduto } : {}),
        ...(cstCbsProduto ? { cst_cbs: cstCbsProduto } : {}),
        ...(produto.cclass_trib_ibs ? { cclass_trib_ibs: produto.cclass_trib_ibs } : {}),
        ...(produto.cclass_trib_cbs ? { cclass_trib_cbs: produto.cclass_trib_cbs } : {}),
        ...(produto.aliquota_ibs ? { aliq_ibs: produto.aliquota_ibs } : {}),
        ...(produto.aliquota_cbs ? { aliq_cbs: produto.aliquota_cbs } : {}),
      }));
      // Permite que o cálculo automático rode de novo com os dados do produto
      setImpostosEditadosManualmente(false);
    }
  };

  // Auto-fill destinatário from cliente/fornecedor and auto-save
  const handleClienteSelect = async (clienteId: string) => {
    const cliente = clientesFornecedores.find((c) => c.id === clienteId);
    if (cliente) {
      // Determinar tipo de pessoa: 0=PF, 1=PJ, 2=Produtor Rural (se tiver IE)
      const cpfCnpjLimpo = (cliente.cpf_cnpj || "").replace(/\D/g, "");
      let destTipo = "1"; // Default: Pessoa Jurídica
      if (cpfCnpjLimpo.length <= 11) {
        // CPF - verificar se tem IE (seria produtor rural)
        destTipo = cliente.inscricao_estadual ? "2" : "0";
      }
      
      const updatedData = {
        ...formData,
        cliente_fornecedor_id: clienteId,
        dest_tipo: destTipo,
        dest_cpf_cnpj: cliente.cpf_cnpj || "",
        dest_nome: cliente.nome,
        dest_ie: cliente.inscricao_estadual || "",
        dest_email: cliente.email || "",
        dest_telefone: cliente.telefone || cliente.celular || "",
        dest_logradouro: cliente.logradouro || "",
        dest_numero: cliente.numero || "",
        dest_complemento: cliente.complemento || "",
        dest_bairro: cliente.bairro || "",
        dest_cidade: cliente.cidade || "",
        dest_uf: cliente.uf || "",
        dest_cep: cliente.cep || "",
      };
      setFormData(updatedData);
      
      if (updatedData.inscricao_produtor_id && updatedData.emitente_id) {
        await autoSaveDraft(updatedData);
      }
    }
  };

  // Auto-fill destinatário from inscrição de produtor (para notas de entrada)
  const handleInscricaoRemetenteSelect = async (inscricaoId: string) => {
    const inscricao = inscricoesCompletas.find((i) => i.id === inscricaoId);
    if (inscricao) {
      const cpfCnpj = (inscricao.cpf_cnpj || "").replace(/\D/g, "");
      
      // Determinar tipo de pessoa conforme NT 2025.002:
      // 0 = Pessoa Física, 1 = Pessoa Jurídica, 2 = Produtor Rural, 3 = Estrangeiro
      let destTipo = "0"; // Default: Pessoa Física
      if (inscricao.produtores?.tipo_produtor === "produtor") {
        destTipo = "2"; // Produtor Rural
      } else if (cpfCnpj.length > 11) {
        destTipo = "1"; // Pessoa Jurídica
      }
      
      const updatedData = {
        ...formData,
        cliente_fornecedor_id: "", // Limpa cliente/fornecedor
        dest_tipo: destTipo,
        dest_cpf_cnpj: cpfCnpj,
        dest_nome: inscricao.produtores?.nome || inscricao.granja || "",
        dest_ie: inscricao.inscricao_estadual || "",
        dest_email: inscricao.email || "",
        dest_telefone: inscricao.telefone || "",
        dest_logradouro: inscricao.logradouro || "",
        dest_numero: inscricao.numero || "",
        dest_complemento: inscricao.complemento || "",
        dest_bairro: inscricao.bairro || "",
        dest_cidade: inscricao.cidade || "",
        dest_uf: inscricao.uf || "",
        dest_cep: inscricao.cep || "",
      };
      setFormData(updatedData);
      
      if (updatedData.inscricao_produtor_id && updatedData.emitente_id) {
        await autoSaveDraft(updatedData);
      }
    }
  };

  /**
   * Status que o salvamento de rascunho pode gravar.
   * Uma nota já autorizada/cancelada/em processamento NUNCA volta para "rascunho":
   * antes, qualquer auto-save (ex.: ao trocar o destinatário) regravava
   * status: "rascunho" e a nota autorizada reaparecia como rascunho na lista.
   */
  const statusParaSalvar = (): string => {
    const atual = statusEfetivo;
    if (["autorizada", "autorizado", "cancelada", "cancelado", "processando", "denegada"].includes(atual)) {
      return statusAtualBanco || existingNota?.status || "rascunho";
    }
    return "rascunho";
  };

  // Auto-save draft function
  const autoSaveDraft = async (data: typeof formData) => {
    if (isAutoSaving) return;
    // Nota autorizada/cancelada é somente leitura — não regravar nada
    if (isReadOnly) return;
    // Outro operador está com a nota aberta — não gravar por cima
    if (bloqueadoPorOutro) return;
    
    const inscricao = inscricoesSocio.find((i) => i.id === data.inscricao_produtor_id);
    const emitenteAuto = inscricao?.emitente_id ? emitentes.find((e) => e.id === inscricao.emitente_id) : null;
    const granjaId = data.granja_id || inscricao?.granja_id || "";

    if (!data.inscricao_produtor_id || !emitenteAuto) return;

    setIsAutoSaving(true);
    setAutoSaveStatus("saving");
    
    try {
      const totals = calculateTotals();
      const notaData = {
        emitente_id: emitenteAuto.id,
        granja_id: granjaId,
        safra_id: cleanUuid(data.safra_id),
        inscricao_produtor_id: data.inscricao_produtor_id,
        natureza_operacao: data.natureza_operacao || "VENDA",
        data_emissao: datetimeLocalParaIso(data.data_emissao),
        data_saida_entrada: datetimeLocalParaIso(data.data_saida_entrada),
        operacao: data.operacao,
        finalidade: data.finalidade,
        cfop_id: cleanUuid(data.cfop_id),
        cliente_fornecedor_id: cleanUuid(data.cliente_fornecedor_id),
        dest_tipo: data.dest_tipo,
        dest_cpf_cnpj: cleanDigits(data.dest_cpf_cnpj, 14),
        dest_nome: data.dest_nome,
        dest_ie: cleanDigits(data.dest_ie, 14),
        dest_email: data.dest_email,
        dest_telefone: cleanDigits(data.dest_telefone, 14),
        dest_logradouro: data.dest_logradouro,
        dest_numero: data.dest_numero,
        dest_complemento: data.dest_complemento,
        dest_bairro: data.dest_bairro,
        dest_cidade: data.dest_cidade,
        dest_uf: data.dest_uf,
        dest_cep: cleanCep(data.dest_cep),
        ind_consumidor_final: data.ind_consumidor_final,
        ind_presenca: data.ind_presenca,
        modalidade_frete: data.modalidade_frete,
        forma_pagamento: data.forma_pagamento,
        tipo_pagamento: data.tipo_pagamento,
        info_complementar: data.info_complementar,
        observacoes: data.observacoes,
        status: statusParaSalvar(),
        total_produtos: totals.totalProdutos,
        total_nota: totals.totalNota,
        total_icms: totals.totalIcms,
        total_pis: totals.totalPis,
        total_cofins: totals.totalCofins,
        valor_pagamento: totals.totalNota,
        transp_nome: data.transp_nome || null,
        transp_cpf_cnpj: cleanDigits(data.transp_cpf_cnpj, 14),
        transp_ie: cleanDigits(data.transp_ie, 14),
        transp_endereco: data.transp_endereco || null,
        transp_cidade: data.transp_cidade || null,
        transp_uf: data.transp_uf || null,
        veiculo_placa: data.veiculo_placa || null,
        veiculo_uf: data.veiculo_uf || null,
        veiculo_rntc: data.veiculo_rntc || null,
        volumes_quantidade: data.volumes_quantidade || null,
        volumes_especie: data.volumes_especie || null,
        volumes_marca: data.volumes_marca || null,
        volumes_numeracao: data.volumes_numeracao || null,
        volumes_peso_bruto: data.volumes_peso_bruto || null,
        volumes_peso_liquido: data.volumes_peso_liquido || null,
      };

      if (isEditing) {
        await updateNotaFiscal.mutateAsync({ id: id!, ...notaData });
      } else {
        const result = await createNotaFiscal.mutateAsync(notaData as any);
        navigate(`/notas-fiscais/${result.id}`, { replace: true });
      }
      
      setAutoSaveStatus("saved");
      toast.success("Rascunho salvo automaticamente", { duration: 2000 });
      setTimeout(() => setAutoSaveStatus("idle"), 3000);
    } catch (error) {
      console.error("Auto-save error:", error);
      setAutoSaveStatus("idle");
    } finally {
      setIsAutoSaving(false);
    }
  };

  // Handle transportadora selection
  const handleTransportadoraSelect = (transportadoraId: string) => {
    const transp = transportadoras.find((t) => t.id === transportadoraId);
    if (transp) {
      setFormData((prev) => ({
        ...prev,
        transp_nome: transp.nome,
        transp_cpf_cnpj: transp.cpf_cnpj || "",
        transp_ie: transp.inscricao_estadual || "",
        transp_endereco: transp.logradouro ? `${transp.logradouro}, ${transp.numero || "S/N"}` : "",
        transp_cidade: transp.cidade || "",
        transp_uf: transp.uf || "",
        veiculo_placa: transp.placa_padrao || "",
        veiculo_uf: transp.uf_placa_padrao || "",
        veiculo_rntc: transp.rntc || "",
      }));
    }
  };

  const cleanDigits = (
    value: string | null | undefined,
    maxLen?: number
  ): string | null => {
    if (!value) return null;
    const digits = value.replace(/\D/g, "");
    const trimmed = maxLen ? digits.slice(0, maxLen) : digits;
    return trimmed.length ? trimmed : null;
  };

  const cleanCep = (cep: string | null | undefined): string | null => cleanDigits(cep, 8);

  const cleanUuid = (value: string | null | undefined): string | null => {
    return value && value.trim() !== "" ? value : null;
  };

  const handleSaveDraft = async () => {
    if (bloqueadoPorOutro) {
      toast.error(`Esta NF-e está sendo editada por ${lock.bloqueadoPorNome}. Aguarde a liberação.`);
      return;
    }
    if (!formData.natureza_operacao) {
      toast.error("Natureza da operação é obrigatória");
      return;
    }

    const inscricao = inscricoesSocio.find((i) => i.id === formData.inscricao_produtor_id);
    const emitenteAuto = inscricao?.emitente_id
      ? emitentes.find((e) => e.id === inscricao.emitente_id)
      : null;
    const granjaId = formData.granja_id || inscricao?.granja_id || "";

    if (!formData.inscricao_produtor_id) {
      toast.error("Selecione uma Inscrição do Produtor");
      return;
    }

    setIsSaving(true);
    try {
      const totals = calculateTotals();
      const notaData: NotaFiscalInsert = {
        ...formData,
        emitente_id: emitenteAuto?.id ?? null,
        granja_id: granjaId,
        safra_id: cleanUuid(formData.safra_id),
        inscricao_produtor_id: formData.inscricao_produtor_id,
        data_emissao: datetimeLocalParaIso(formData.data_emissao),
        data_saida_entrada: datetimeLocalParaIso(formData.data_saida_entrada),
        cfop_id: cleanUuid(formData.cfop_id),
        cliente_fornecedor_id: cleanUuid(formData.cliente_fornecedor_id),
        dest_cpf_cnpj: cleanDigits(formData.dest_cpf_cnpj, 14),
        dest_ie: cleanDigits(formData.dest_ie, 14),
        dest_telefone: cleanDigits(formData.dest_telefone, 14),
        dest_cep: cleanCep(formData.dest_cep),
        status: statusParaSalvar(),
        total_produtos: totals.totalProdutos,
        total_nota: totals.totalNota,
        total_icms: totals.totalIcms,
        total_pis: totals.totalPis,
        total_cofins: totals.totalCofins,
        valor_pagamento: totals.totalNota,
      } as NotaFiscalInsert;

      if (isEditing) {
        await updateNotaFiscal.mutateAsync({ id, ...notaData });
        toast.success("Rascunho atualizado!");
      } else {
        const result = await createNotaFiscal.mutateAsync(notaData);
        navigate(`/notas-fiscais/${result.id}`);
        toast.success("Rascunho criado!");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEmitirNfe = async () => {
    if (!id || itens.length === 0) {
      toast.error("Salve o rascunho e adicione itens antes de emitir");
      return;
    }

    // Revalida o bloqueio/status no banco antes de transmitir: se outro
    // operador já autorizou ou está editando a nota, não emitimos de novo.
    await lock.recarregar();
    if (bloqueadoPorOutro) {
      toast.error(`Esta NF-e está sendo editada por ${lock.bloqueadoPorNome}. Aguarde a liberação.`);
      return;
    }
    if (statusEfetivo !== "rascunho") {
      toast.error(`Esta NF-e não está mais em rascunho (status atual: ${statusAtualBanco || statusEfetivo}).`);
      queryClient.invalidateQueries({ queryKey: ["notas-fiscais"] });
      return;
    }

    const inscricao = inscricoesSocio.find((i) => i.id === formData.inscricao_produtor_id);
    
    if (!inscricao) {
      toast.error("Selecione uma Inscrição do Sócio (Emitente)");
      return;
    }

    const emitente = inscricao.emitente_id
      ? emitentes.find((e) => e.id === inscricao.emitente_id)
      : null;

    if (!emitente) {
      toast.error("Esta inscrição não tem Emitente NF-e vinculado. Vincule um emitente no cadastro da inscrição.");
      return;
    }

    if (!emitente.api_configurada) {
      toast.error("Configure a API do emitente antes de emitir");
      return;
    }

    // Provedor fiscal configurado no emitente (Focus NFe ou ACBr API)
    const providerEmit = (emitente as { api_provider?: string | null }).api_provider;
    // Somente a Focus NFe tem verificação prévia de habilitação; ACBr e Unimake validam na emissão.
    const isAcbr = providerEmit === "acbrapi" || providerEmit === "unimake";
    const nomeProvedor = providerEmit === "unimake" ? "Unimake" : providerEmit === "acbrapi" ? "ACBr API" : "Focus NFe";

    // Open emission dialog
    setIsEmissionDialogOpen(true);
    setEmissionStatus({ step: "validating", message: `Verificando habilitação do emitente na ${nomeProvedor}...`, progress: 5 });

    // Validação prévia (somente Focus NFe): o CPF/CNPJ está habilitado na conta?
    // OBS: a Focus NFe pode retornar 404 em homologação mesmo para empresas
    // cadastradas no painel. Por isso só bloqueamos quando o erro é claramente
    // de token inválido; nos demais casos avisamos e seguimos, deixando o SEFAZ
    // retornar o erro definitivo. Na ACBr API a habilitação é validada na emissão.
    if (!isAcbr && inscricao.cpf_cnpj) {
      const verif = await verificarEmpresa.verificar({
        emitente_id: emitente.id,
        cpf_cnpj: inscricao.cpf_cnpj,
      });

      if (verif.success && verif.habilitada === false) {
        const docFmt = inscricao.cpf_cnpj;
        if (verif.codigo === "token_invalido_ou_sem_permissao") {
          const diag = typeof verif.detalhes === "object" && verif.detalhes !== null ? verif.detalhes as {
            token_prefix?: string;
            ambiente_label?: string;
            status_http?: number;
            orientacao?: string[];
          } : null;
          setEmissionStatus({
            step: "error",
            message: "Token da Focus NFe inválido ou sem permissão",
            progress: 100,
            details: [
              verif.mensagem || `O token cadastrado neste emitente não tem permissão para a conta da Focus NFe que contém o CPF/CNPJ ${docFmt}.`,
              diag?.token_prefix ? `Token usado: ${diag.token_prefix}` : null,
              `Ambiente: ${verif.ambiente_label ?? diag?.ambiente_label ?? "não informado"}`,
              diag?.status_http ? `HTTP Focus: ${diag.status_http}` : null,
              ...(diag?.orientacao ?? []),
            ].filter(Boolean).join("\n"),
          });
          return;
        }
        toast.warning("Aviso da Focus NFe (verificação prévia)", {
          description: `${verif.mensagem || `Não foi possível confirmar a habilitação do CPF/CNPJ ${docFmt} na Focus NFe.`} Vamos tentar a emissão mesmo assim — o SEFAZ retornará o erro definitivo caso haja problema.`,
          duration: 8000,
        });
      }
      // Se a verificação falhou tecnicamente (success=false), seguimos mesmo assim
      // — pode ser indisponibilidade temporária da API — a emissão dará o erro real.
    }

    setEmissionStatus({ step: "validating", message: "Validando dados da nota fiscal...", progress: 10 });

    if (!inscricao.cpf_cnpj || !inscricao.inscricao_estadual) {
      setEmissionStatus({ 
        step: "error", 
        message: "Dados do emitente incompletos", 
        progress: 100,
        details: "Preencha CPF/CNPJ e Inscrição Estadual na Inscrição do Produtor."
      });
      return;
    }

    if (!formData.data_emissao) {
      setEmissionStatus({ 
        step: "error", 
        message: "Data de emissão é obrigatória", 
        progress: 100 
      });
      return;
    }

    if (!inscricao.logradouro || !inscricao.cidade || !inscricao.uf) {
      setEmissionStatus({ 
        step: "error", 
        message: "Endereço do emitente incompleto", 
        progress: 100,
        details: "Preencha logradouro, cidade e UF na Inscrição do Produtor."
      });
      return;
    }

    setEmissionStatus({ step: "mapping", message: "Preparando documento fiscal...", progress: 30 });
    setIsEmitting(true);

    try {
      const notaData: NotaFiscalData = {
        id,
        data_emissao: datetimeLocalParaIso(formData.data_emissao),
        data_saida_entrada: datetimeLocalParaIso(formData.data_saida_entrada),
        natureza_operacao: formData.natureza_operacao || "",
        operacao: formData.operacao ?? 1,
        finalidade: formData.finalidade ?? 1,
        ind_consumidor_final: formData.ind_consumidor_final ?? 0,
        ind_presenca: formData.ind_presenca ?? 9,
        modalidade_frete: formData.modalidade_frete ?? 9,
        forma_pagamento: formData.forma_pagamento ?? 0,
        info_complementar: formData.info_complementar || null,
        info_fisco: null,
        dest_cpf_cnpj: formData.dest_cpf_cnpj || null,
        dest_nome: formData.dest_nome || null,
        dest_ie: formData.dest_ie || null,
        dest_logradouro: formData.dest_logradouro || null,
        dest_numero: formData.dest_numero || null,
        dest_bairro: formData.dest_bairro || null,
        dest_cidade: formData.dest_cidade || null,
        dest_uf: formData.dest_uf || null,
        dest_cep: formData.dest_cep || null,
        dest_tipo: formData.dest_tipo || null,
        dest_email: formData.dest_email || null,
        dest_telefone: formData.dest_telefone || null,
        inscricaoProdutor: {
          telefone: (((inscricao as unknown) as { telefone?: string | null } | null)?.telefone) || null,
          cpf_cnpj: inscricao.cpf_cnpj,
          inscricao_estadual: inscricao.inscricao_estadual,
          logradouro: inscricao.logradouro,
          numero: inscricao.numero,
          complemento: inscricao.complemento,
          bairro: inscricao.bairro,
          cidade: inscricao.cidade,
          uf: inscricao.uf,
          cep: inscricao.cep,
          produtorNome: inscricao.produtores?.nome || null,
          granjaNome: inscricao.granjas?.razao_social || inscricao.granjas?.nome_fantasia || null,
        },
        emitente: emitente ? { crt: emitente.crt } : undefined,
        transp_nome: formData.transp_nome || null,
        transp_cpf_cnpj: formData.transp_cpf_cnpj || null,
        transp_ie: (formData as any).transp_ie || null,
        transp_endereco: (formData as any).transp_endereco || null,
        transp_cidade: (formData as any).transp_cidade || null,
        transp_uf: (formData as any).transp_uf || null,
        veiculo_placa: formData.veiculo_placa || null,
        veiculo_uf: (formData as any).veiculo_uf || null,
      };

      const itensData: NotaFiscalItemData[] = itens.map((item) => ({
        numero_item: item.numero_item,
        codigo: item.codigo,
        descricao: item.descricao,
        cfop: item.cfop,
        unidade: item.unidade,
        quantidade: item.quantidade,
        valor_unitario: item.valor_unitario,
        valor_total: item.valor_total,
        ncm: item.ncm,
        origem: item.origem,
        cst_icms: item.cst_icms,
        modalidade_bc_icms: (item as any).modalidade_bc_icms ?? null,
        base_icms: item.base_icms,
        aliq_icms: item.aliq_icms,
        valor_icms: item.valor_icms,
        cst_pis: item.cst_pis,
        base_pis: item.base_pis,
        aliq_pis: item.aliq_pis,
        valor_pis: item.valor_pis,
        cst_cofins: item.cst_cofins,
        base_cofins: item.base_cofins,
        aliq_cofins: item.aliq_cofins,
        valor_cofins: item.valor_cofins,
        cst_ipi: item.cst_ipi,
        base_ipi: item.base_ipi,
        aliq_ipi: item.aliq_ipi,
        valor_ipi: item.valor_ipi,
        valor_desconto: item.valor_desconto,
        valor_frete: (item as any).valor_frete ?? null,
        valor_seguro: (item as any).valor_seguro ?? null,
        valor_outros: (item as any).valor_outros ?? null,
        // Reforma Tributária (NT 2025.002)
        cst_ibs: item.cst_ibs,
        base_ibs: item.base_ibs,
        aliq_ibs: item.aliq_ibs,
        valor_ibs: item.valor_ibs,
        cclass_trib_ibs: item.cclass_trib_ibs,
        cst_cbs: item.cst_cbs,
        base_cbs: item.base_cbs,
        aliq_cbs: item.aliq_cbs,
        valor_cbs: item.valor_cbs,
        cclass_trib_cbs: item.cclass_trib_cbs,
        cst_is: item.cst_is,
        base_is: item.base_is,
        aliq_is: item.aliq_is,
        valor_is: item.valor_is,
      }));

      setEmissionStatus({ step: "sending", message: "Enviando para a SEFAZ...", progress: 50 });

      const result = await focusNfe.emitirNfe(id, notaData, itensData);

      if (result.success && result.ref) {
        setEmissionStatus({ step: "processing", message: "Aguardando retorno da SEFAZ...", progress: 70 });
        
        // Start polling for status updates
        const pollResult = await focusNfe.pollStatus(result.ref as string, id);
        
        if (pollResult.success) {
          const realStatus = (pollResult.data as Record<string, unknown>)?.status as string;
          const chaveAcesso = (pollResult.data as Record<string, unknown>)?.chave_nfe as string;
          const protocolo = (pollResult.data as Record<string, unknown>)?.protocolo as string;
          
          // Invalidar cache para recarregar dados da nota com status atualizado
          queryClient.invalidateQueries({ queryKey: ["notas-fiscais"] });
          
          if (realStatus === "autorizado" || realStatus === "autorizada") {
            setEmissionStatus({ 
              step: "success", 
              message: "NF-e autorizada com sucesso!", 
              progress: 100,
              details: `Protocolo: ${protocolo || "N/A"}`
            });

            // Auto-vincular a compra/devolução pendente correspondente
            try {
              const vinc = await vincularNfeAutorizada(id);
              if (vinc.vinculadoId) {
                const label = vinc.tipo === "compra_cereais" ? "compra de cereais" : "devolução de depósito";
                toast.success(`NF-e vinculada automaticamente à ${label} pendente.`);
                queryClient.invalidateQueries({ queryKey: ["compras-cereais"] });
                queryClient.invalidateQueries({ queryKey: ["devolucoes-deposito"] });
              } else if (vinc.tipo && vinc.candidatos > 1) {
                toast.info(
                  `Existem ${vinc.candidatos} ${vinc.tipo === "compra_cereais" ? "compras" : "devoluções"} pendentes compatíveis. Vincule manualmente na respectiva lista.`,
                );
              }
            } catch (err) {
              console.error("Erro ao vincular NFe à origem:", err);
            }
          } else if (realStatus === "erro_autorizacao" || realStatus === "rejeitado" || realStatus === "rejeitada") {
            const motivo = (pollResult.data as Record<string, unknown>)?.mensagem_sefaz as string || 
                           (pollResult.data as Record<string, unknown>)?.motivo_status as string ||
                           "Verifique os dados e tente novamente.";
            setEmissionStatus({ 
              step: "error", 
              message: "NF-e rejeitada pela SEFAZ", 
              progress: 100,
              details: motivo
            });
          } else {
            // Status intermediário ou desconhecido
            setEmissionStatus({ 
              step: "processing", 
              message: `Status: ${realStatus}`, 
              progress: 80,
              details: "Aguardando processamento..."
            });
          }
        } else {
          setEmissionStatus({ 
            step: "error", 
            message: pollResult.error || "Erro ao consultar status", 
            progress: 100,
            details: "Verifique os dados informados e tente novamente."
          });
        }
      } else if (result.success && (result as { jaAutorizada?: boolean }).jaAutorizada) {
        queryClient.invalidateQueries({ queryKey: ["notas-fiscais"] });
        setEmissionStatus({ step: "success", message: "Esta NF-e já está autorizada", progress: 100 });
      } else {
        const r = result as { error?: string; details?: Record<string, unknown> };
        const motivoSefaz = (r.details?.mensagem_sefaz as string) || (r.details?.motivo_status as string);
        const motivo = motivoSefaz && motivoSefaz !== r.error ? motivoSefaz : undefined;
        const errosValidacao = Array.isArray(r.details?.errors)
          ? (r.details?.errors as unknown[]).map(String)
          : [];
        setEmissionStatus({ 
          step: "error", 
          message: errosValidacao.length > 0
            ? "NF-e não enviada à SEFAZ — corrija as pendências abaixo"
            : "NF-e não emitida", 
          progress: 100,
          details: errosValidacao.length > 0
            ? errosValidacao.join("\n")
            : [r.error, motivo].filter(Boolean).join("\n") || "Verifique os dados informados e tente novamente."
        });
      }
    } catch (error) {
      console.error("Erro ao emitir:", error);
      setEmissionStatus({ 
        step: "error", 
        message: "Erro inesperado ao emitir NF-e", 
        progress: 100,
        details: error instanceof Error ? error.message : "Erro desconhecido"
      });
    } finally {
      setIsEmitting(false);
    }
  };

  const handleCloseEmissionDialog = () => {
    if (emissionStatus.step === "success" || emissionStatus.step === "error" || emissionStatus.step === "idle") {
      setIsEmissionDialogOpen(false);
      setEmissionStatus({ step: "idle", message: "", progress: 0 });
    }
  };

  const calculateTotals = () => {
    const totalProdutos = itens.reduce((acc, item) => acc + (item.valor_total || 0), 0);
    const totalDesconto = itens.reduce((acc, item) => acc + (item.valor_desconto || 0), 0);
    const totalIcms = itens.reduce((acc, item) => acc + (item.valor_icms || 0), 0);
    const totalPis = itens.reduce((acc, item) => acc + (item.valor_pis || 0), 0);
    const totalCofins = itens.reduce((acc, item) => acc + (item.valor_cofins || 0), 0);
    // Reforma Tributária
    const totalIbs = itens.reduce((acc, item) => acc + (item.valor_ibs || 0), 0);
    const totalCbs = itens.reduce((acc, item) => acc + (item.valor_cbs || 0), 0);
    const totalIs = itens.reduce((acc, item) => acc + (item.valor_is || 0), 0);
    const totalNota = totalProdutos - totalDesconto;

    return { totalProdutos, totalDesconto, totalIcms, totalPis, totalCofins, totalIbs, totalCbs, totalIs, totalNota };
  };

  const handleOpenItemDialog = (item?: any) => {
    // Buscar alíquotas padrão do emitente para Reforma Tributária
    const emitente = emitentes.find((e) => e.id === formData.emitente_id);
    const defaultIbs = emitente?.aliq_ibs_padrao || 0;
    const defaultCbs = emitente?.aliq_cbs_padrao || 0;
    const defaultIs = emitente?.aliq_is_padrao || 0;
    const defaultCstIbs = emitente?.cst_ibs_padrao || "000";
    const defaultCstCbs = emitente?.cst_cbs_padrao || "000";

    if (item) {
      setSelectedItem(item);
      // Se o item foi salvo com o CST genérico "000" (padrão antigo do emitente) mas o
      // produto tem classificação própria de IBS/CBS, o cadastro do produto prevalece.
      const produtoDoItem = produtos.find((p) => p.id === item.produto_id);
      const cstIbsProduto = produtoDoItem?.cst_ibs
        || (produtoDoItem?.cclass_trib_ibs ? produtoDoItem.cclass_trib_ibs.slice(0, 3) : null);
      const cstCbsProduto = produtoDoItem?.cst_cbs
        || (produtoDoItem?.cclass_trib_cbs ? produtoDoItem.cclass_trib_cbs.slice(0, 3) : null);
      const itemCstIbsGenerico = !item.cst_ibs || item.cst_ibs === "000";
      const itemCstCbsGenerico = !item.cst_cbs || item.cst_cbs === "000";
      setItemFormData({
        produto_id: item.produto_id || "",
        codigo: item.codigo || "",
        descricao: item.descricao || "",
        ncm: item.ncm || "",
        cfop: item.cfop || "",
        unidade: item.unidade || "",
        quantidade: item.quantidade || 1,
        valor_unitario: item.valor_unitario || 0,
        valor_total: item.valor_total || 0,
        valor_desconto: item.valor_desconto || 0,
        origem: item.origem || 0,
        cst_icms: item.cst_icms || "00",
        aliq_icms: item.aliq_icms ?? 0,
        cst_pis: item.cst_pis || "01",
        aliq_pis: item.aliq_pis ?? 1.65,
        cst_cofins: item.cst_cofins || "01",
        aliq_cofins: item.aliq_cofins ?? 7.6,
        // Reforma Tributária
        cst_ibs: (itemCstIbsGenerico && cstIbsProduto) ? cstIbsProduto : (item.cst_ibs || defaultCstIbs),
        aliq_ibs: item.aliq_ibs || produtoDoItem?.aliquota_ibs || defaultIbs,
        cst_cbs: (itemCstCbsGenerico && cstCbsProduto) ? cstCbsProduto : (item.cst_cbs || defaultCstCbs),
        aliq_cbs: item.aliq_cbs || produtoDoItem?.aliquota_cbs || defaultCbs,
        cst_is: item.cst_is || "000",
        aliq_is: item.aliq_is ?? defaultIs,
        cclass_trib_ibs: item.cclass_trib_ibs || produtoDoItem?.cclass_trib_ibs || "",
        cclass_trib_cbs: item.cclass_trib_cbs || produtoDoItem?.cclass_trib_cbs || "",
      });
      // Item existente: considera os impostos como já definidos pelo usuário
      setImpostosEditadosManualmente(true);
    } else {
      setSelectedItem(null);
      setItemFormData({
        produto_id: "",
        codigo: "",
        descricao: "",
        ncm: "",
        cfop: formData.cfop_id ? cfops.find((c) => c.id === formData.cfop_id)?.codigo || "" : "",
        unidade: "",
        quantidade: 1,
        valor_unitario: 0,
        valor_total: 0,
        valor_desconto: 0,
        origem: 0,
        cst_icms: "00",
        aliq_icms: 0,
        cst_pis: "01",
        aliq_pis: 1.65,
        cst_cofins: "01",
        aliq_cofins: 7.6,
        // Reforma Tributária - usar CST/alíquotas padrão do emitente
        cst_ibs: defaultCstIbs,
        aliq_ibs: defaultIbs,
        cst_cbs: defaultCstCbs,
        aliq_cbs: defaultCbs,
        cst_is: "000",
        aliq_is: defaultIs,
        cclass_trib_ibs: "",
        cclass_trib_cbs: "",
      });
      // Novo item: auto-cálculo habilitado
      setImpostosEditadosManualmente(false);
    }
    setIsItemDialogOpen(true);
  };

  const handleSaveItem = async () => {
    if (!itemFormData.descricao) {
      toast.error("Descrição do item é obrigatória");
      return;
    }
    if (!id) {
      toast.error("Salve o rascunho da nota primeiro");
      return;
    }

    const base = itemFormData.valor_total || 0;
    const CST_PIS_COFINS_TRIBUTADOS = ["01", "02", "05"];
    const CST_ICMS_TRIBUTADOS = ["00", "10", "20", "70", "90"];
    const pisTributa = CST_PIS_COFINS_TRIBUTADOS.includes(itemFormData.cst_pis || "");
    const cofinsTributa = CST_PIS_COFINS_TRIBUTADOS.includes(itemFormData.cst_cofins || "");
    const icmsTributa = CST_ICMS_TRIBUTADOS.includes(itemFormData.cst_icms || "");

    // Reforma Tributária: se o item ficou com o CST genérico "000" (padrão antigo do
    // emitente) mas o produto tem classificação própria de IBS/CBS, o cadastro do
    // produto prevalece — é ele que carrega o enquadramento fiscal correto do item.
    const produtoDoItem = produtos.find((p) => p.id === itemFormData.produto_id);
    const cstIbsProduto = produtoDoItem?.cst_ibs
      || (produtoDoItem?.cclass_trib_ibs ? produtoDoItem.cclass_trib_ibs.slice(0, 3) : null);
    const cstCbsProduto = produtoDoItem?.cst_cbs
      || (produtoDoItem?.cclass_trib_cbs ? produtoDoItem.cclass_trib_cbs.slice(0, 3) : null);
    const cstIbsFinal = (!itemFormData.cst_ibs || itemFormData.cst_ibs === "000")
      ? (cstIbsProduto || itemFormData.cst_ibs || "000")
      : itemFormData.cst_ibs;
    const cstCbsFinal = (!itemFormData.cst_cbs || itemFormData.cst_cbs === "000")
      ? (cstCbsProduto || itemFormData.cst_cbs || "000")
      : itemFormData.cst_cbs;
    const cclassTribIbsFinal = itemFormData.cclass_trib_ibs || produtoDoItem?.cclass_trib_ibs || "";
    const cclassTribCbsFinal = itemFormData.cclass_trib_cbs || produtoDoItem?.cclass_trib_cbs || "";

    const ibsTributa = cstIbsCbsTemTributacao(cstIbsFinal);
    const cbsTributa = cstIbsCbsTemTributacao(cstCbsFinal);
    const aliqPisFinal = pisTributa ? (itemFormData.aliq_pis ?? 0) : 0;
    const aliqCofinsFinal = cofinsTributa ? (itemFormData.aliq_cofins ?? 0) : 0;
    const aliqIcmsFinal = icmsTributa ? (itemFormData.aliq_icms ?? 0) : 0;
    const aliqIbsFinal = ibsTributa
      ? (itemFormData.aliq_ibs || produtoDoItem?.aliquota_ibs || 0)
      : 0;
    const aliqCbsFinal = cbsTributa
      ? (itemFormData.aliq_cbs || produtoDoItem?.aliquota_cbs || 0)
      : 0;
    const itemData = {
      nota_fiscal_id: id,
      numero_item: selectedItem ? selectedItem.numero_item : itens.length + 1,
      produto_id: itemFormData.produto_id || null,
      codigo: itemFormData.codigo || null,
      descricao: itemFormData.descricao!,
      ncm: itemFormData.ncm || null,
      cfop: itemFormData.cfop || null,
      unidade: itemFormData.unidade || "UN",
      quantidade: itemFormData.quantidade || 1,
      valor_unitario: itemFormData.valor_unitario || 0,
      valor_total: itemFormData.valor_total || 0,
      valor_desconto: itemFormData.valor_desconto || 0,
      origem: itemFormData.origem || 0,
      cst_icms: itemFormData.cst_icms || null,
      base_icms: icmsTributa ? base : 0,
      aliq_icms: aliqIcmsFinal,
      valor_icms: Number((base * (aliqIcmsFinal / 100)).toFixed(2)),
      cst_pis: itemFormData.cst_pis || null,
      base_pis: pisTributa ? base : 0,
      aliq_pis: aliqPisFinal,
      valor_pis: Number((base * (aliqPisFinal / 100)).toFixed(2)),
      cst_cofins: itemFormData.cst_cofins || null,
      base_cofins: cofinsTributa ? base : 0,
      aliq_cofins: aliqCofinsFinal,
      valor_cofins: Number((base * (aliqCofinsFinal / 100)).toFixed(2)),
      // Reforma Tributária (IBS, CBS, IS)
      cst_ibs: cstIbsFinal || null,
      base_ibs: ibsTributa ? base : 0,
      aliq_ibs: aliqIbsFinal,
      valor_ibs: Number((base * (aliqIbsFinal / 100)).toFixed(2)),
      cst_cbs: cstCbsFinal || null,
      base_cbs: cbsTributa ? base : 0,
      aliq_cbs: aliqCbsFinal,
      valor_cbs: Number((base * (aliqCbsFinal / 100)).toFixed(2)),
      cst_is: itemFormData.cst_is || null,
      base_is: base,
      aliq_is: itemFormData.aliq_is ?? 0,
      valor_is: Number((base * ((itemFormData.aliq_is ?? 0) / 100)).toFixed(2)),
      cclass_trib_ibs: ibsTributa ? (cclassTribIbsFinal || null) : null,
      cclass_trib_cbs: cbsTributa ? (cclassTribCbsFinal || null) : null,
    } as any;

    if (selectedItem) {
      await updateItem.mutateAsync({ id: selectedItem.id, ...itemData });
    } else {
      await createItem.mutateAsync(itemData);
    }
    setIsItemDialogOpen(false);
  };

  // Função para calcular impostos automaticamente
  const handleCalculateTaxes = (silent = false) => {
    // Buscar dados necessários
    const emitente = emitentes.find((e) => e.id === formData.emitente_id);
    const cfop = cfops.find((c) => c.id === formData.cfop_id);
    const produto = produtos.find((p) => p.id === itemFormData.produto_id);
    const inscricao = inscricoesSocio.find((i) => i.id === formData.inscricao_produtor_id);
    
    if (!emitente || !cfop) {
      if (!silent) toast.error("Selecione um emitente e CFOP para calcular os impostos");
      return;
    }

    // Buscar UF do emitente através da granja
    const granjaEmitente = inscricao?.granja_id 
      ? clientesFornecedores.find((c) => c.granja_id === inscricao.granja_id) 
      : null;
    
    const ufEmitente = granjaEmitente?.uf || inscricao?.uf || "SP";
    
    const input: TaxCalculatorInput = {
      valorTotal: itemFormData.valor_total || 0,
      crt: emitente.crt,
      aliqIcmsPadrao: emitente.aliq_icms_padrao,
      aliqPisPadrao: emitente.aliq_pis_padrao,
      aliqCofinsPadrao: emitente.aliq_cofins_padrao,
      aliqIbsPadrao: emitente.aliq_ibs_padrao,
      aliqCbsPadrao: emitente.aliq_cbs_padrao,
      aliqIsPadrao: emitente.aliq_is_padrao,
      cstPisPadraoEmitente: emitente.cst_pis_padrao,
      cstCofinsPadraoEmitente: emitente.cst_cofins_padrao,
      cstIbsPadraoEmitente: emitente.cst_ibs_padrao,
      cstCbsPadraoEmitente: emitente.cst_cbs_padrao,
      ufEmitente: ufEmitente,
      cfopCodigo: itemFormData.cfop || cfop.codigo,
      incidenciaIcms: cfop.incidencia_icms ?? true,
      incidenciaPisCofins: cfop.incidencia_pis_cofins ?? true,
      incidenciaIbsCbs: cfop.incidencia_ibs_cbs ?? false,
      cstIcmsPadrao: cfop.cst_icms_padrao,
      cstPisPadrao: cfop.cst_pis_padrao,
      cstCofinsPadrao: cfop.cst_cofins_padrao,
      cstIbsPadrao: cfop.cst_ibs_padrao,
      cstCbsPadrao: cfop.cst_cbs_padrao,
      cstIsPadrao: cfop.cst_is_padrao,
      produtoCstIcms: produto?.cst_icms || null,
      produtoCstPis: produto?.cst_pis || null,
      produtoCstCofins: produto?.cst_cofins || null,
      produtoCstIbs: produto?.cst_ibs || null,
      produtoCstCbs: produto?.cst_cbs || null,
      produtoCstIs: produto?.cst_is || null,
      produtoAliqIbs: produto?.aliquota_ibs || null,
      produtoAliqCbs: produto?.aliquota_cbs || null,
      produtoCclassTribIbs: produto?.cclass_trib_ibs || null,
      produtoCclassTribCbs: produto?.cclass_trib_cbs || null,
      ufDestinatario: formData.dest_uf || "SP",
      origemProduto: itemFormData.origem || 0,
    };

    const result = calculateTaxes(input);

    setItemFormData((prev) => ({
      ...prev,
      cst_icms: result.cstIcms,
      aliq_icms: result.aliqIcms,
      cst_pis: result.cstPis,
      aliq_pis: result.aliqPis,
      cst_cofins: result.cstCofins,
      aliq_cofins: result.aliqCofins,
      cst_ibs: result.cstIbs,
      aliq_ibs: result.aliqIbs,
      cst_cbs: result.cstCbs,
      aliq_cbs: result.aliqCbs,
      cst_is: result.cstIs,
      aliq_is: result.aliqIs,
      cclass_trib_ibs: result.cclassTribIbs || "",
      cclass_trib_cbs: result.cclassTribCbs || "",
      origem: result.origem,
    }));

    setImpostosEditadosManualmente(false);
    if (!silent) toast.success("Impostos calculados automaticamente");
  };

  // Auto-cálculo dos impostos quando os campos necessários estão prontos
  useEffect(() => {
    if (!isItemDialogOpen) return;
    if (impostosEditadosManualmente) return;
    if (!(itemFormData.valor_total && itemFormData.valor_total > 0)) return;
    if (!formData.emitente_id || !formData.cfop_id) return;
    if (!itemFormData.produto_id) return;
    handleCalculateTaxes(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isItemDialogOpen,
    itemFormData.produto_id,
    itemFormData.valor_total,
    formData.cfop_id,
    formData.emitente_id,
    impostosEditadosManualmente,
  ]);

  const goToNextTab = () => {
    const currentIndex = TABS.findIndex((t) => t.id === currentTab);
    if (currentIndex < TABS.length - 1) {
      setCurrentTab(TABS[currentIndex + 1].id);
    }
  };

  const goToPreviousTab = () => {
    const currentIndex = TABS.findIndex((t) => t.id === currentTab);
    if (currentIndex > 0) {
      setCurrentTab(TABS[currentIndex - 1].id);
    }
  };

  const getStepStatus = (step: EmissionStep): "pending" | "active" | "completed" | "error" => {
    const steps: EmissionStep[] = ["validating", "mapping", "sending", "processing"];
    const currentIndex = steps.indexOf(emissionStatus.step);
    const stepIndex = steps.indexOf(step);

    if (emissionStatus.step === "error") {
      if (stepIndex <= currentIndex) return "error";
      return "pending";
    }
    if (emissionStatus.step === "success") return "completed";
    if (stepIndex < currentIndex) return "completed";
    if (stepIndex === currentIndex) return "active";
    return "pending";
  };

  const totals = calculateTotals();

  if (isLoadingNotas) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <Spinner />
        </div>
      </AppLayout>
    );
  }

  const renderEmitente = () => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Emitente</CardTitle>
        <CardDescription>
          Selecione a inscrição do <strong>sócio (pessoa física ou jurídica)</strong> que vai emitir esta NF-e
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="inscricao_produtor_id">Inscrição do Sócio (Emitente) *</Label>
          <Select isSearchable
            value={formData.inscricao_produtor_id || ""}
            onValueChange={(value) => {
              const inscricao = inscricoesSocio.find((i) => i.id === value);
              setFormData({ 
                ...formData, 
                inscricao_produtor_id: value,
                granja_id: inscricao?.granja_id || "",
              });
            }}
            disabled={isReadOnly}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a inscrição do sócio" />
            </SelectTrigger>
            <SelectContent>
              {(() => {
                const comEmitente = inscricoesSocio.filter((i) => i.emitente_id);
                const atual = inscricoesSocio.find((i) => i.id === formData.inscricao_produtor_id);
                const lista = atual && !atual.emitente_id ? [atual, ...comEmitente] : comEmitente;
                if (lista.length === 0) {
                  return (
                    <div className="px-3 py-2 text-sm text-muted-foreground">
                      Nenhuma inscrição de sócio com emitente NF-e configurado. Cadastre um emitente em <strong>Emitentes NF-e</strong> e vincule-o à inscrição do sócio.
                    </div>
                  );
                }
                return lista.map((inscricao) => {
                  const emitenteInsc = inscricao.emitente_id
                    ? emitentes.find((e) => e.id === inscricao.emitente_id)
                    : null;
                  const semApi = !emitenteInsc?.api_configurada;
                  return (
                    <SelectItem key={inscricao.id} value={inscricao.id} disabled={semApi}>
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {inscricao.is_emitente_principal && "★ "}
                          {semApi && "⚠ "}
                          {inscricao.nome_fantasia ? `${inscricao.nome_fantasia} — ` : ""}
                          Sócio: {inscricao.produtores?.nome}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          IE {inscricao.inscricao_estadual} • Granja: {inscricao.granjas?.razao_social || inscricao.granja}
                          {semApi && " • sem emissor configurado"}
                        </span>
                      </div>
                    </SelectItem>
                  );
                });
              })()}
            </SelectContent>
          </Select>
        </div>

        {(formData.inscricao_produtor_id || formData.emitente_id) && (
          <div className="p-3 rounded-md bg-muted/50 border">
            {autoEmitente ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <span>
                  Emitente NF-e vinculado:{" "}
                  <strong>
                    {selectedInscricao?.produtores?.nome || autoEmitente.granja?.razao_social}
                  </strong>
                  {selectedInscricao?.cpf_cnpj && (
                    <> — {(selectedInscricao.cpf_cnpj.replace(/\D/g, "").length > 11 ? "CNPJ" : "CPF")}: <strong>{selectedInscricao.cpf_cnpj}</strong></>
                  )}
                </span>
                <Badge variant={autoEmitente.ambiente === 1 ? "default" : "secondary"} className="ml-2">
                  {autoEmitente.ambiente === 1 ? "Produção" : "Homologação"}
                </Badge>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                <span>Esta inscrição não tem Emitente NF-e vinculado. Abra o cadastro da inscrição e vincule um emitente (CPF do sócio para PF ou CNPJ para PJ).</span>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );

  const renderOperacao = () => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Dados da Operação</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="operacao">Operação</Label>
            <Select isSearchable
              value={String(formData.operacao)}
              onValueChange={(value) => setFormData({ ...formData, operacao: Number(value) })}
              disabled={isReadOnly}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OPERACOES.map((op) => (
                  <SelectItem key={op.value} value={String(op.value)}>
                    {op.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="finalidade">Finalidade</Label>
            <Select isSearchable
              value={String(formData.finalidade)}
              onValueChange={(value) => setFormData({ ...formData, finalidade: Number(value) })}
              disabled={isReadOnly}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FINALIDADES.map((fin) => (
                  <SelectItem key={fin.value} value={String(fin.value)}>
                    {fin.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
           <div className="space-y-2 md:col-span-2">
            <Label htmlFor="cfop_id">CFOP</Label>
            <ComboboxFilter
              value={formData.cfop_id || ""}
              onValueChange={(value) => setFormData({ ...formData, cfop_id: value })}
              options={cfops
                .filter((c) => c.ativo && (formData.operacao === 1 ? c.tipo === "saida" : c.tipo === "entrada"))
                .map((cfop) => ({
                  value: cfop.id,
                  label: `${cfop.codigo} - ${cfop.descricao}`,
                }))}
              placeholder="Selecione o CFOP"
              searchPlaceholder="Buscar CFOP..."
              emptyText="Nenhum CFOP encontrado"
              allLabel="Todos"
              disabled={isReadOnly}
              popoverWidth="w-[500px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="data_emissao">Data e Hora de Emissão *</Label>
            <Input
              id="data_emissao"
              type="datetime-local"
              step={60}
              value={formData.data_emissao || ""}
              onChange={(e) => setFormData({ ...formData, data_emissao: e.target.value })}
              disabled={isReadOnly}
            />
            <p className="text-xs text-muted-foreground">
              {existingNota?.data_emissao && existingNota.data_emissao.includes("T") && !/T00:00:00/.test(existingNota.data_emissao)
                ? `Emissão registrada em ${formatDateTimeSP(existingNota.data_emissao)} (horário de Brasília).`
                : "No momento da transmissão à SEFAZ o servidor ajusta a data/hora de emissão para o instante real da autorização."}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="data_saida_entrada">Data e Hora de Saída/Entrada</Label>
            <Input
              id="data_saida_entrada"
              type="datetime-local"
              value={formData.data_saida_entrada || ""}
              onChange={(e) => setFormData({ ...formData, data_saida_entrada: e.target.value })}
              disabled={isReadOnly}
            />
            <p className="text-xs text-muted-foreground">
              Momento em que a mercadoria saiu (ou entrou) do estabelecimento. Se ficar em branco, a SEFAZ usa a data de emissão.
            </p>
          </div>
        </div>
        <div className="space-y-2">
          <Label>Safra da venda</Label>
          <ComboboxFilter
            value={formData.safra_id || undefined}
            onValueChange={(value) => setFormData({ ...formData, safra_id: value || "" })}
            options={safras.map(safra => ({ value: safra.id, label: safra.nome }))}
            placeholder={carregandoSafras ? "Carregando safras..." : "Selecione a safra"}
            searchPlaceholder="Buscar safra da venda..."
            emptyText="Nenhuma safra encontrada"
            allLabel="Sem safra"
            disabled={isReadOnly || carregandoSafras || !!erroSafras}
          />
          <p className="text-xs text-muted-foreground">
            {erroSafras ? "Não foi possível carregar as safras. Reabra a nota para tentar novamente."
              : "Vincula esta venda ao relatório de produção. Não altera os dados fiscais do XML."}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="natureza_operacao">Natureza da Operação *</Label>
            <Input
              id="natureza_operacao"
              value={formData.natureza_operacao || ""}
              onChange={(e) => setFormData({ ...formData, natureza_operacao: e.target.value })}
              placeholder="Ex: Venda de Produção"
              maxLength={60}
              disabled={isReadOnly}
            />
        </div>
      </CardContent>
    </Card>
  );

  const renderDestinatario = () => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Destinatário</CardTitle>
        <CardDescription>
          Selecione um cliente/fornecedor existente ou preencha manualmente
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isReadOnly && (
          <div className="space-y-2">
            <Label>Importar de Cliente/Fornecedor</Label>
            <ComboboxFilter
              value=""
              onValueChange={(v) => { if (v) handleClienteSelect(v); }}
              options={clientesFornecedores
                .filter((c) => c.ativo)
                .map((cliente) => ({
                  value: cliente.id,
                  label: `${cliente.nome}${cliente.nome_fantasia ? ` (${cliente.nome_fantasia})` : ''}`,
                  sublabel: cliente.cpf_cnpj || undefined,
                }))}
              placeholder="Selecione para importar dados"
              searchPlaceholder="Buscar por nome, CPF ou CNPJ..."
              allLabel="Limpar seleção"
              popoverWidth="w-[480px]"
              disabled={isReadOnly}
            />
          </div>
        )}

        {/* Seletor adicional para notas de entrada - importar de inscrição de produtor */}
        {!isReadOnly && formData.operacao === 0 && (
          <div className="space-y-2">
            <Label>Importar de Inscrição de Produtor (Remetente)</Label>
            <Select isSearchable onValueChange={handleInscricaoRemetenteSelect} disabled={isReadOnly}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione uma inscrição de produtor" />
              </SelectTrigger>
              <SelectContent>
                {inscricoesCompletas.filter((i) => i.ativa).map((inscricao) => (
                  <SelectItem key={inscricao.id} value={inscricao.id}>
                    {inscricao.nome_fantasia ? `${inscricao.nome_fantasia} - ` : ""}
                    {inscricao.produtores?.nome || inscricao.granja} - IE: {inscricao.inscricao_estadual}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Use esta opção para notas de entrada (contra-nota) onde o remetente é um produtor
            </p>
          </div>
        )}

        {!isReadOnly && <Separator />}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dest_tipo">Tipo</Label>
            <Select isSearchable
              value={formData.dest_tipo || "1"}
              onValueChange={(value) => setFormData({ ...formData, dest_tipo: value })}
              disabled={isReadOnly}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_PESSOA.map((tipo) => (
                  <SelectItem key={tipo.value} value={tipo.value}>
                    {tipo.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="dest_cpf_cnpj">
              {TIPOS_PESSOA.find(t => t.value === formData.dest_tipo)?.docLabel || "CPF/CNPJ"}
            </Label>
            <Input
              id="dest_cpf_cnpj"
              value={formData.dest_cpf_cnpj || ""}
              onChange={(e) => setFormData({ ...formData, dest_cpf_cnpj: e.target.value })}
              maxLength={14}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dest_ie">Inscrição Estadual</Label>
            <Input
              id="dest_ie"
              value={formData.dest_ie || ""}
              onChange={(e) => setFormData({ ...formData, dest_ie: e.target.value })}
              disabled={isReadOnly}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="dest_nome">Nome/Razão Social</Label>
          <Input
            id="dest_nome"
            value={formData.dest_nome || ""}
            onChange={(e) => setFormData({ ...formData, dest_nome: e.target.value })}
            maxLength={60}
            disabled={isReadOnly}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dest_email">E-mail</Label>
            <Input
              id="dest_email"
              type="email"
              value={formData.dest_email || ""}
              onChange={(e) => setFormData({ ...formData, dest_email: e.target.value })}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dest_telefone">Telefone</Label>
            <Input
              id="dest_telefone"
              value={formData.dest_telefone || ""}
              onChange={(e) => setFormData({ ...formData, dest_telefone: e.target.value })}
              disabled={isReadOnly}
            />
          </div>
        </div>

        <Separator />
        <p className="text-sm font-medium">Endereço</p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dest_cep">CEP</Label>
            <Input
              id="dest_cep"
              value={formData.dest_cep || ""}
              onChange={(e) => setFormData({ ...formData, dest_cep: e.target.value })}
              maxLength={8}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="dest_logradouro">Logradouro</Label>
            <Input
              id="dest_logradouro"
              value={formData.dest_logradouro || ""}
              onChange={(e) => setFormData({ ...formData, dest_logradouro: e.target.value })}
              maxLength={60}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dest_numero">Número</Label>
            <Input
              id="dest_numero"
              value={formData.dest_numero || ""}
              onChange={(e) => setFormData({ ...formData, dest_numero: e.target.value })}
              maxLength={10}
              disabled={isReadOnly}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dest_complemento">Complemento</Label>
            <Input
              id="dest_complemento"
              value={formData.dest_complemento || ""}
              onChange={(e) => setFormData({ ...formData, dest_complemento: e.target.value })}
              maxLength={60}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dest_bairro">Bairro</Label>
            <Input
              id="dest_bairro"
              value={formData.dest_bairro || ""}
              onChange={(e) => setFormData({ ...formData, dest_bairro: e.target.value })}
              maxLength={60}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dest_cidade">Cidade</Label>
            <Input
              id="dest_cidade"
              value={formData.dest_cidade || ""}
              onChange={(e) => setFormData({ ...formData, dest_cidade: e.target.value })}
              maxLength={60}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dest_uf">UF</Label>
            <Select isSearchable
              value={formData.dest_uf || ""}
              onValueChange={(value) => setFormData({ ...formData, dest_uf: value })}
              disabled={isReadOnly}
            >
              <SelectTrigger>
                <SelectValue placeholder="UF" />
              </SelectTrigger>
              <SelectContent>
                {UFS.map((uf) => (
                  <SelectItem key={uf} value={uf}>
                    {uf}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderItens = () => (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Itens da NF-e</CardTitle>
              <CardDescription>
                {isReadOnly 
                  ? "Visualização dos itens da nota fiscal" 
                  : isEditing 
                    ? "Adicione produtos à nota fiscal" 
                    : "Salve o rascunho primeiro para adicionar itens"
                }
              </CardDescription>
            </div>
            {isEditing && !isReadOnly && (
              <Button onClick={() => handleOpenItemDialog()} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Item
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {!isEditing ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Salve o rascunho da nota para adicionar itens
            </p>
          ) : isLoadingItens ? (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
              <Table className="min-w-[980px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead className="w-20">NCM</TableHead>
                    <TableHead className="w-16">Un.</TableHead>
                    <TableHead className="text-right w-20">Qtd.</TableHead>
                    <TableHead className="text-right w-28">Vlr Unit.</TableHead>
                    <TableHead className="text-right w-28">Total</TableHead>
                    <TableHead className="w-20">CST IBS</TableHead>
                    <TableHead className="text-right w-28">IBS</TableHead>
                    <TableHead className="w-20">CST CBS</TableHead>
                    <TableHead className="text-right w-28">CBS</TableHead>
                    {!isReadOnly && <TableHead className="w-20">Ações</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itens.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.numero_item}</TableCell>
                      <TableCell className="truncate max-w-[200px]">{item.descricao}</TableCell>
                      <TableCell className="font-mono text-xs">{item.ncm || "-"}</TableCell>
                      <TableCell>{item.unidade}</TableCell>
                      <TableCell className="text-right">{formatBrazilianQuantity(item.quantidade, 3)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.valor_unitario)}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(item.valor_total)}</TableCell>
                      <TableCell className="font-mono text-xs">{item.cst_ibs || "-"}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.valor_ibs || 0)}</TableCell>
                      <TableCell className="font-mono text-xs">{item.cst_cbs || "-"}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.valor_cbs || 0)}</TableCell>
                      {!isReadOnly && (
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenItemDialog(item)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={async () => { if (await confirmarExclusao('Tem certeza que deseja excluir este item da nota?')) deleteItem.mutate(item.id); }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                  {itens.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={isReadOnly ? 11 : 12} className="text-center py-4 text-muted-foreground">
                        Nenhum item adicionado
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
                {itens.length > 0 && (
                  <TableFooter>
                    <TableRow>
                      <TableCell colSpan={6} className="text-right font-medium">
                        Total Produtos:
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {formatCurrency(totals.totalProdutos)}
                      </TableCell>
                      <TableCell />
                      <TableCell className="text-right font-bold">
                        {formatCurrency(totals.totalIbs)}
                      </TableCell>
                      <TableCell />
                      <TableCell className="text-right font-bold">
                        {formatCurrency(totals.totalCbs)}
                      </TableCell>
                      {!isReadOnly && <TableCell />}
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Totais Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Totais</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Produtos</p>
              <p className="text-lg font-semibold">{formatCurrency(totals.totalProdutos)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Desconto</p>
              <p className="text-lg font-semibold">{formatCurrency(totals.totalDesconto)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total ICMS</p>
              <p className="text-lg font-semibold">{formatCurrency(totals.totalIcms)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total IBS</p>
              <p className="text-lg font-semibold">{formatCurrency(totals.totalIbs)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total CBS</p>
              <p className="text-lg font-semibold">{formatCurrency(totals.totalCbs)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Nota</p>
              <p className="text-2xl font-bold text-primary">{formatCurrency(totals.totalNota)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Handler para adicionar nota referenciada
  const handleAddNotaReferenciada = async (nota: NotaReferenciadaTemp) => {
    if (!id) {
      toast.error("Salve a NF-e primeiro antes de adicionar notas referenciadas.");
      return;
    }
    
    try {
      await createNotaReferenciada.mutateAsync({
        nota_fiscal_id: id,
        tipo: nota.tipo,
        chave_nfe: nota.chave_nfe || null,
        nfp_uf: nota.nfp_uf || null,
        nfp_aamm: nota.nfp_aamm || null,
        nfp_cnpj: nota.nfp_cnpj || null,
        nfp_cpf: nota.nfp_cpf || null,
        nfp_ie: nota.nfp_ie || null,
        nfp_modelo: nota.tipo === 'nfp' ? '04' : null,
        nfp_serie: nota.nfp_serie || null,
        nfp_numero: nota.nfp_numero || null,
      });
    } catch (error) {
      // Erro já tratado no hook
    }
  };

  const handleDeleteNotaReferenciada = async (notaRefId: string) => {
    if (!id) return;
    if (!(await confirmarExclusao('Tem certeza que deseja excluir esta nota referenciada?'))) return;
    try {
      await deleteNotaReferenciada.mutateAsync({ id: notaRefId, notaFiscalId: id });
    } catch (error) {
      // Erro já tratado no hook
    }
  };

  const handleEditNotaReferenciada = (nota: any) => {
    setEditingNotaReferenciada({
      id: nota.id,
      tipo: nota.tipo,
      chave_nfe: nota.chave_nfe || undefined,
      nfp_uf: nota.nfp_uf || undefined,
      nfp_aamm: nota.nfp_aamm || undefined,
      nfp_cnpj: nota.nfp_cnpj || undefined,
      nfp_cpf: nota.nfp_cpf || undefined,
      nfp_ie: nota.nfp_ie || undefined,
      nfp_serie: nota.nfp_serie || undefined,
      nfp_numero: nota.nfp_numero || undefined,
    });
    setIsNotaReferenciadaDialogOpen(true);
  };

  const handleUpdateNotaReferenciada = async (notaRefId: string, nota: NotaReferenciadaTemp) => {
    if (!id) return;
    try {
      await updateNotaReferenciada.mutateAsync({
        id: notaRefId,
        notaFiscalId: id,
        data: {
          tipo: nota.tipo,
          chave_nfe: nota.chave_nfe || null,
          nfp_uf: nota.nfp_uf || null,
          nfp_aamm: nota.nfp_aamm || null,
          nfp_cnpj: nota.nfp_cnpj || null,
          nfp_cpf: nota.nfp_cpf || null,
          nfp_ie: nota.nfp_ie || null,
          nfp_modelo: nota.tipo === 'nfp' ? '04' : null,
          nfp_serie: nota.nfp_serie || null,
          nfp_numero: nota.nfp_numero || null,
        },
      });
      setEditingNotaReferenciada(null);
    } catch (error) {
      // Erro já tratado no hook
    }
  };

  const renderReferencias = () => (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base">Notas Fiscais Referenciadas</CardTitle>
            <CardDescription>
              {isReadOnly 
                ? "Notas fiscais referenciadas nesta NF-e" 
                : "Adicione NFe ou NFP de produtor que devem ser referenciadas (obrigatório para contra-notas)"}
            </CardDescription>
          </div>
          {!isReadOnly && isEditing && (
            <Button onClick={() => setIsNotaReferenciadaDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Adicionar
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!isEditing ? (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Salve a NF-e como rascunho primeiro para adicionar notas referenciadas.
            </AlertDescription>
          </Alert>
        ) : isLoadingReferencias ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : notasReferenciadas.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Link2 className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>Nenhuma nota referenciada</p>
            {!isReadOnly && (
              <p className="text-sm">Clique em "Adicionar" para referenciar NFe ou NFP</p>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Identificação</TableHead>
                <TableHead>Detalhes</TableHead>
                {!isReadOnly && <TableHead className="w-[100px]">Ações</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {notasReferenciadas.map((nota) => (
                <TableRow key={nota.id}>
                  <TableCell>
                    <Badge variant={nota.tipo === 'nfe' ? 'default' : 'secondary'}>
                      {nota.tipo === 'nfe' ? 'NF-e' : 'NFP'}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {nota.tipo === 'nfe' ? (
                      <span className="break-all">{nota.chave_nfe}</span>
                    ) : (
                      <span>
                        Série {nota.nfp_serie} Nº {nota.nfp_numero}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {nota.tipo === 'nfp' && (
                      <span>
                        {nota.nfp_uf} • {nota.nfp_aamm} • {nota.nfp_cpf || nota.nfp_cnpj}
                      </span>
                    )}
                  </TableCell>
                  {!isReadOnly && (
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditNotaReferenciada(nota)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteNotaReferenciada(nota.id)}
                          disabled={deleteNotaReferenciada.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {/* Dialog para adicionar/editar nota referenciada */}
      <NotaReferenciadaForm
        open={isNotaReferenciadaDialogOpen}
        onOpenChange={(open) => {
          setIsNotaReferenciadaDialogOpen(open);
          if (!open) setEditingNotaReferenciada(null);
        }}
        onAdd={handleAddNotaReferenciada}
        onUpdate={handleUpdateNotaReferenciada}
        editingNota={editingNotaReferenciada}
        inscricao={{
          cpf_cnpj: formData.dest_cpf_cnpj,
          inscricao_estadual: formData.dest_ie,
          uf: formData.dest_uf,
        }}
      />
    </Card>
  );

  const renderTransporte = () => (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Transporte</CardTitle>
        <CardDescription>
          Informações sobre o frete e transportadora
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="modalidade_frete">Modalidade do Frete</Label>
            <Select isSearchable
              value={String(formData.modalidade_frete)}
              onValueChange={(value) => setFormData({ ...formData, modalidade_frete: Number(value) })}
              disabled={isReadOnly}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODALIDADES_FRETE.map((mod) => (
                  <SelectItem key={mod.value} value={String(mod.value)}>
                    {mod.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {formData.modalidade_frete !== 9 && !isReadOnly && (
            <div className="space-y-2">
              <Label>Importar Transportadora</Label>
              <Select isSearchable onValueChange={handleTransportadoraSelect} disabled={isReadOnly}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione transportadora" />
                </SelectTrigger>
                <SelectContent>
                  {transportadoras.filter((t) => t.ativa).map((transp) => (
                    <SelectItem key={transp.id} value={transp.id}>
                      {transp.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {formData.modalidade_frete !== 9 && (
          <>
            <Separator />
            <p className="text-sm font-medium">Dados da Transportadora</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="transp_nome">Nome</Label>
                <Input
                  id="transp_nome"
                  value={formData.transp_nome || ""}
                  onChange={(e) => {
                    const nome = e.target.value;
                    setFormData((prev: any) => ({
                      ...prev,
                      transp_nome: nome,
                      // A SEFAZ exige UF do transportador: sugere UF da placa/emitente
                      transp_uf:
                        prev.transp_uf ||
                        (nome ? prev.veiculo_uf || selectedInscricao?.uf || "" : ""),
                    }));
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="transp_cpf_cnpj">CPF/CNPJ</Label>
                <Input
                  id="transp_cpf_cnpj"
                  value={formData.transp_cpf_cnpj || ""}
                  onChange={(e) => {
                    const doc = e.target.value;
                    setFormData((prev: any) => ({
                      ...prev,
                      transp_cpf_cnpj: doc,
                      transp_uf:
                        prev.transp_uf ||
                        (doc ? prev.veiculo_uf || selectedInscricao?.uf || "" : ""),
                    }));
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="transp_ie">IE</Label>
                <Input
                  id="transp_ie"
                  value={formData.transp_ie || ""}
                  onChange={(e) => setFormData({ ...formData, transp_ie: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="transp_endereco">Endereço</Label>
                <Input
                  id="transp_endereco"
                  value={formData.transp_endereco || ""}
                  onChange={(e) => setFormData({ ...formData, transp_endereco: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="transp_cidade">Cidade</Label>
                  <Input
                    id="transp_cidade"
                    value={formData.transp_cidade || ""}
                    onChange={(e) => setFormData({ ...formData, transp_cidade: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="transp_uf">
                    UF {formData.transp_nome || formData.transp_cpf_cnpj ? "*" : ""}
                  </Label>

                  <Select isSearchable
                    value={formData.transp_uf || ""}
                    onValueChange={(value) => setFormData({ ...formData, transp_uf: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="UF" />
                    </SelectTrigger>
                    <SelectContent>
                      {UFS.map((uf) => (
                        <SelectItem key={uf} value={uf}>
                          {uf}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Separator />
            <p className="text-sm font-medium">Veículo</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="veiculo_placa">Placa</Label>
                <Input
                  id="veiculo_placa"
                  value={formData.veiculo_placa || ""}
                  maxLength={7}
                  placeholder="ABC1D23"
                  onChange={(e) => {
                    const placa = e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 7);
                    setFormData((prev: any) => ({
                      ...prev,
                      veiculo_placa: placa,
                      // Sugere a UF automaticamente (transportador > emitente) para evitar
                      // a Rejeição 574 (UF do veículo não informada)
                      veiculo_uf:
                        prev.veiculo_uf ||
                        (placa
                          ? prev.transp_uf || selectedInscricao?.uf || ""
                          : ""),
                    }));
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="veiculo_uf" className={placaSemUf ? "text-destructive" : undefined}>
                  UF {formData.veiculo_placa ? "*" : ""}
                </Label>
                <Select isSearchable
                  value={formData.veiculo_uf || ""}
                  onValueChange={(value) => setFormData({ ...formData, veiculo_uf: value })}
                >
                  <SelectTrigger className={placaSemUf ? "border-destructive ring-1 ring-destructive" : undefined}>
                    <SelectValue placeholder="UF" />
                  </SelectTrigger>
                  <SelectContent>
                    {UFS.map((uf) => (
                      <SelectItem key={uf} value={uf}>
                        {uf}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {placaSemUf && (
                  <p className="text-xs text-destructive">
                    Obrigatório quando a placa é informada — a SEFAZ rejeita a NF-e sem a UF do veículo (Rejeição 574).
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="veiculo_rntc">RNTC</Label>
                <Input
                  id="veiculo_rntc"
                  value={formData.veiculo_rntc || ""}
                  onChange={(e) => setFormData({ ...formData, veiculo_rntc: e.target.value })}
                />
              </div>
            </div>

            <Separator />
            <p className="text-sm font-medium">Volumes</p>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="space-y-2">
                <Label htmlFor="volumes_quantidade">Quantidade</Label>
                <Input
                  id="volumes_quantidade"
                  type="number"
                  value={formData.volumes_quantidade || ""}
                  onChange={(e) => setFormData({ ...formData, volumes_quantidade: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="volumes_especie">Espécie</Label>
                <Input
                  id="volumes_especie"
                  value={formData.volumes_especie || ""}
                  onChange={(e) => setFormData({ ...formData, volumes_especie: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="volumes_marca">Marca</Label>
                <Input
                  id="volumes_marca"
                  value={formData.volumes_marca || ""}
                  onChange={(e) => setFormData({ ...formData, volumes_marca: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="volumes_numeracao">Numeração</Label>
                <Input
                  id="volumes_numeracao"
                  value={formData.volumes_numeracao || ""}
                  onChange={(e) => setFormData({ ...formData, volumes_numeracao: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="volumes_peso_bruto">Peso Bruto</Label>
                <CurrencyInput
                  id="volumes_peso_bruto"
                  value={formData.volumes_peso_bruto}
                  onChange={(value) => setFormData({ ...formData, volumes_peso_bruto: value })}
                  decimals={3}
                  prefix=""
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="volumes_peso_liquido">Peso Líquido</Label>
                <CurrencyInput
                  id="volumes_peso_liquido"
                  value={formData.volumes_peso_liquido}
                  onChange={(value) => setFormData({ ...formData, volumes_peso_liquido: value })}
                  decimals={3}
                  prefix=""
                />
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );

  const handleAddDuplicata = async () => {
    if (!id) return;
    await createDuplicata.mutateAsync({
      nota_fiscal_id: id,
      numero: novaDuplicata.numero || null,
      data_vencimento: novaDuplicata.data_vencimento || null,
      valor: novaDuplicata.valor || null,
    });
    setNovaDuplicata({ numero: "", data_vencimento: "", valor: 0 });
  };

  const handleDeleteDuplicata = async (duplicataId: string) => {
    if (!(await confirmarExclusao('Tem certeza que deseja excluir esta duplicata?'))) return;
    await deleteDuplicata.mutateAsync(duplicataId);
  };

  const totalDuplicatas = duplicatas.reduce((acc, d) => acc + (d.valor || 0), 0);

  const renderCobranca = () => {
    const totalNota = existingNota?.total_nota || 0;
    const saldoRestante = totalNota - totalDuplicatas;
    const nota = existingNota as any;

    return (
      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Banknote className="h-4 w-4" />
              Dados da Fatura
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Número da Fatura</Label>
                <Input value={nota?.numero_fatura || ""} disabled className="bg-muted" />
              </div>
              <div className="space-y-2">
                <Label>Valor Original</Label>
                <Input value={formatCurrency(nota?.valor_original || totalNota)} disabled className="bg-muted text-right" />
              </div>
              <div className="space-y-2">
                <Label>Desconto</Label>
                <Input value={formatCurrency(nota?.valor_desconto_fatura || 0)} disabled className="bg-muted text-right" />
              </div>
              <div className="space-y-2">
                <Label>Valor Líquido</Label>
                <Input value={formatCurrency(nota?.valor_liquido_fatura || totalNota)} disabled className="bg-muted text-right font-bold" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Duplicatas / Parcelas</CardTitle>
            <CardDescription>Total: {formatCurrency(totalDuplicatas)} | Saldo: {formatCurrency(saldoRestante)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {duplicatas.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Número</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="w-16"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {duplicatas.map((dup) => (
                    <TableRow key={dup.id}>
                      <TableCell>{dup.numero || "-"}</TableCell>
                      <TableCell>{dup.data_vencimento ? new Date(dup.data_vencimento + "T00:00:00").toLocaleDateString("pt-BR") : "-"}</TableCell>
                      <TableCell className="text-right font-medium">{formatCurrency(dup.valor || 0)}</TableCell>
                      <TableCell>
                        {!isReadOnly && (
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteDuplicata(dup.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2}>Total</TableCell>
                    <TableCell className="text-right font-bold">{formatCurrency(totalDuplicatas)}</TableCell>
                    <TableCell></TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            )}
            {!isReadOnly && isEditing && (
              <div className="border rounded-lg p-4 bg-muted/30">
                <p className="text-sm font-medium mb-3">Adicionar Duplicata</p>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>Número</Label>
                    <Input value={novaDuplicata.numero} onChange={(e) => setNovaDuplicata({ ...novaDuplicata, numero: e.target.value })} placeholder="001/01" />
                  </div>
                  <div className="space-y-2">
                    <Label>Vencimento</Label>
                    <Input type="date" value={novaDuplicata.data_vencimento} onChange={(e) => setNovaDuplicata({ ...novaDuplicata, data_vencimento: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label>Valor</Label>
                    <CurrencyInput value={novaDuplicata.valor} onChange={(value) => setNovaDuplicata({ ...novaDuplicata, valor: value || 0 })} />
                  </div>
                  <div className="flex items-end">
                    <Button type="button" onClick={handleAddDuplicata} disabled={createDuplicata.isPending} className="w-full">
                      <Plus className="h-4 w-4 mr-2" />Adicionar
                    </Button>
                  </div>
                </div>
              </div>
            )}
            {duplicatas.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Banknote className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>Nenhuma duplicata cadastrada</p>
                <p className="text-sm">Para vendas a prazo, adicione as parcelas acima.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  const renderPagamento = () => (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Pagamento</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="forma_pagamento">Forma</Label>
              <Select isSearchable
                value={String(formData.forma_pagamento)}
                onValueChange={(value) => setFormData({ ...formData, forma_pagamento: Number(value) })}
                disabled={isReadOnly}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMAS_PAGAMENTO.map((forma) => (
                    <SelectItem key={forma.value} value={String(forma.value)}>
                      {forma.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tipo_pagamento">Tipo</Label>
              <Select isSearchable
                value={formData.tipo_pagamento || "90"}
                onValueChange={(value) => setFormData({ ...formData, tipo_pagamento: value })}
                disabled={isReadOnly}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_PAGAMENTO.map((tipo) => (
                    <SelectItem key={tipo.value} value={tipo.value}>
                      {tipo.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Informações Adicionais</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="info_complementar">Informações Complementares (impresso no DANFE)</Label>
            <Textarea
              id="info_complementar"
              value={formData.info_complementar || ""}
              onChange={(e) => setFormData({ ...formData, info_complementar: e.target.value })}
              rows={3}
              disabled={isReadOnly}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="observacoes">Observações Internas</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes || ""}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              rows={2}
              disabled={isReadOnly}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderDadosNota = () => {
    const getOperacaoLabel = (op: number | null) => OPERACOES.find(o => o.value === op)?.label || "-";
    const getFinalidadeLabel = (fin: number | null) => FINALIDADES.find(f => f.value === fin)?.label || "-";
    const getModalidadeFreteLabel = (mod: number | null) => MODALIDADES_FRETE.find(m => m.value === mod)?.label || "-";
    const getFormaPagamentoLabel = (forma: number | null) => FORMAS_PAGAMENTO.find(f => f.value === forma)?.label || "-";
    const getTipoPagamentoLabel = (tipo: string | null) => TIPOS_PAGAMENTO.find(t => t.value === tipo)?.label || "-";
    
    const getIndPresencaLabel = (ind: number | null) => {
      const labels: Record<number, string> = {
        0: "Não se aplica",
        1: "Operação presencial",
        2: "Operação não presencial, Internet",
        3: "Operação não presencial, Teleatendimento",
        4: "NFC-e em operação com entrega em domicílio",
        5: "Operação presencial, fora do estabelecimento",
        9: "Operação não presencial, outros",
      };
      return labels[ind || 0] || "-";
    };

    const nota = existingNota;
    const cfop = cfops.find(c => c.id === formData.cfop_id);

    return (
      <div className="space-y-4">
        {/* Identificação da NF-e */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Identificação da NF-e</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Modelo</p>
                <p className="font-medium">{nota?.modelo || "55"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Série</p>
                <p className="font-medium">{nota?.serie || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Número</p>
                <p className="font-medium">{nota?.numero || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge variant={
                  nota?.status === "autorizada" ? "default" :
                  nota?.status === "rejeitada" || nota?.status === "cancelada" || nota?.status === "erro_autorizacao" ? "destructive" :
                  "secondary"
                }>
                  {nota?.status || "rascunho"}
                </Badge>
              </div>
            </div>
            
            {nota?.chave_acesso && (
              <div className="mt-4 p-3 bg-muted/50 rounded">
                <p className="text-muted-foreground text-xs mb-1">Chave de Acesso</p>
                <p className="font-mono text-sm break-all">{nota.chave_acesso}</p>
              </div>
            )}
            
            {nota?.protocolo && (
              <div className="mt-2 p-3 bg-muted/50 rounded">
                <p className="text-muted-foreground text-xs mb-1">Protocolo de Autorização</p>
                <p className="font-mono text-sm">{nota.protocolo}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Datas */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Datas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Data e Hora de Emissão</p>
                {isReadOnly ? (
                  <p className="font-medium">
                    {nota?.data_emissao
                      ? (() => {
                          const dateStr = nota.data_emissao;
                          const semHora =
                            !dateStr.includes("T") ||
                            /T00:00:00(\.0+)?(Z|[+-]00:?00)?$/.test(dateStr);
                          if (!semHora) return formatDateTimeSP(dateStr);
                          const [year, month, day] = dateStr.substring(0, 10).split("-");
                          const fonteHora = nota.data_autorizacao || nota.created_at;
                          const hora = fonteHora ? formatSP(fonteHora, "HH:mm") : "";
                          return `${day}/${month}/${year}${hora ? ` ${hora}` : ""}`;
                        })()
                      : "-"}
                  </p>
                ) : (
                  <Input
                    type="datetime-local"
                    step={60}
                    value={formData.data_emissao || ""}
                    onChange={(e) => setFormData({ ...formData, data_emissao: e.target.value })}
                    className="h-8 text-sm"
                  />
                )}
              </div>
              <div>
                <p className="text-muted-foreground">Data e Hora de Saída/Entrada</p>
                {isReadOnly ? (
                  <p className="font-medium">
                    {nota?.data_saida_entrada
                      ? formatDateTimeSP(nota.data_saida_entrada)
                      : "-"}
                  </p>
                ) : (
                  <Input
                    type="datetime-local"
                    value={formData.data_saida_entrada || ""}
                    onChange={(e) => setFormData({ ...formData, data_saida_entrada: e.target.value })}
                    className="h-8 text-sm"
                  />
                )}
              </div>
              <div>
                <p className="text-muted-foreground">Última Atualização</p>
                <p className="font-medium">
                  {nota?.updated_at
                    ? formatDateTimeSP(nota.updated_at)
                    : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operação e Finalidade */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Operação e Finalidade</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Tipo de Operação</p>
                <p className="font-medium">{getOperacaoLabel(formData.operacao)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Finalidade</p>
                <p className="font-medium">{getFinalidadeLabel(formData.finalidade)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Consumidor Final</p>
                <p className="font-medium">{formData.ind_consumidor_final === 1 ? "Sim" : "Não"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Ind. Presença</p>
                <p className="font-medium text-xs">{getIndPresencaLabel(formData.ind_presenca)}</p>
              </div>
            </div>
            <Separator className="my-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Natureza da Operação</p>
                <p className="font-medium">{formData.natureza_operacao || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">CFOP</p>
                <p className="font-medium">{cfop ? `${cfop.codigo} - ${cfop.descricao}` : "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Totalizadores */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Totalizadores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Valor Produtos</p>
                <p className="font-medium">{formatCurrency(nota?.total_produtos || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor Frete</p>
                <p className="font-medium">{formatCurrency(nota?.total_frete || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor Seguro</p>
                <p className="font-medium">{formatCurrency(nota?.total_seguro || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor Desconto</p>
                <p className="font-medium">{formatCurrency(nota?.total_desconto || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Outras Despesas</p>
                <p className="font-medium">{formatCurrency(nota?.total_outros || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Total Nota</p>
                <p className="font-bold text-primary">{formatCurrency(nota?.total_nota || 0)}</p>
              </div>
            </div>
            
            <Separator className="my-4" />
            <p className="text-sm font-medium mb-3">Impostos</p>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Valor ICMS</p>
                <p className="font-medium">{formatCurrency(nota?.total_icms || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor PIS</p>
                <p className="font-medium">{formatCurrency(nota?.total_pis || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor COFINS</p>
                <p className="font-medium">{formatCurrency(nota?.total_cofins || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor IPI</p>
                <p className="font-medium">{formatCurrency(nota?.total_ipi || 0)}</p>
              </div>
            </div>

            {/* Reforma Tributária */}
            <Separator className="my-4" />
            <p className="text-sm font-medium mb-3">Reforma Tributária (NT 2025.002)</p>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Valor IBS</p>
                <p className="font-medium">{formatCurrency(nota?.total_ibs || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor CBS</p>
                <p className="font-medium">{formatCurrency(nota?.total_cbs || 0)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor IS</p>
                <p className="font-medium">{formatCurrency(nota?.total_is || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transporte Resumo */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Transporte</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Modalidade Frete</p>
                <p className="font-medium">{getModalidadeFreteLabel(formData.modalidade_frete)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Transportadora</p>
                <p className="font-medium">{nota?.transp_nome || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">CNPJ Transp.</p>
                <p className="font-medium">{nota?.transp_cpf_cnpj || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Placa</p>
                <p className="font-medium">{nota?.veiculo_placa || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Qtd Volumes</p>
                <p className="font-medium">{nota?.volumes_quantidade || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Peso Bruto</p>
                <p className="font-medium">{nota?.volumes_peso_bruto || "-"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Peso Líquido</p>
                <p className="font-medium">{nota?.volumes_peso_liquido || "-"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pagamento Resumo */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Pagamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Forma Pagamento</p>
                <p className="font-medium">{getFormaPagamentoLabel(formData.forma_pagamento)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Tipo Pagamento</p>
                <p className="font-medium">{getTipoPagamentoLabel(formData.tipo_pagamento)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Valor Pagamento</p>
                <p className="font-medium">{formatCurrency(nota?.valor_pagamento || 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Informações Adicionais */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Informações Adicionais</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {nota?.info_complementar && (
              <div>
                <p className="text-muted-foreground text-sm">Informações Complementares (DANFE)</p>
                <p className="text-sm mt-1 p-3 bg-muted/50 rounded whitespace-pre-wrap">
                  {nota.info_complementar}
                </p>
              </div>
            )}
            {nota?.info_fisco && (
              <div>
                <p className="text-muted-foreground text-sm">Informações ao Fisco</p>
                <p className="text-sm mt-1 p-3 bg-muted/50 rounded whitespace-pre-wrap">
                  {nota.info_fisco}
                </p>
              </div>
            )}
            {nota?.observacoes && (
              <div>
                <p className="text-muted-foreground text-sm">Observações Internas</p>
                <p className="text-sm mt-1 p-3 bg-muted/50 rounded whitespace-pre-wrap">
                  {nota.observacoes}
                </p>
              </div>
            )}
            {nota?.motivo_status && (
              <div>
                <p className="text-muted-foreground text-sm">Retorno SEFAZ</p>
                <Alert variant={
                  nota.status === "autorizada" ? "default" : 
                  nota.status === "rejeitada" || nota.status === "erro_autorizacao" ? "destructive" : 
                  "default"
                } className="mt-1">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="font-mono text-sm whitespace-pre-wrap">
                    {nota.motivo_status}
                  </AlertDescription>
                </Alert>
              </div>
            )}
            {!nota?.info_complementar && !nota?.info_fisco && !nota?.observacoes && !nota?.motivo_status && (
              <p className="text-muted-foreground text-sm">Nenhuma informação adicional</p>
            )}
          </CardContent>
        </Card>

        {/* URLs e Downloads */}
        {(nota?.xml_url || nota?.danfe_url) && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Arquivos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {nota?.xml_url && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => focusNfe.downloadArquivo(nota?.uuid_api || `nfe_${id}`, "xml", id!)}
                  >
                    <Download className="h-4 w-4 mr-1" /> Download XML
                  </Button>
                )}
                {nota?.danfe_url && (
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => focusNfe.downloadArquivo(nota?.uuid_api || `nfe_${id}`, "danfe", id!)}
                  >
                    <Download className="h-4 w-4 mr-1" /> Download DANFE
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  const renderCurrentTab = () => {
    switch (currentTab) {
      case "emitente":
        return renderEmitente();
      case "operacao":
        return renderOperacao();
      case "destinatario":
        return renderDestinatario();
      case "itens":
        return renderItens();
      case "referencias":
        return renderReferencias();
      case "transporte":
        return renderTransporte();
      case "cobranca":
        return renderCobranca();
      case "pagamento":
        return renderPagamento();
      case "dados_nota":
        return renderDadosNota();
      default:
        return null;
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/notas-fiscais")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <PageHeader
            title={isEditing ? "Editar NF-e" : "Nova NF-e"}
            description="Emissão de Nota Fiscal Eletrônica (NT 2025.002)"
          />
        </div>

        {/* Banner de bloqueio: outro operador está com esta nota aberta */}
        {bloqueadoPorOutro && (
          <Alert className="border-orange-500 bg-orange-50 dark:bg-orange-950">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertTitle className="text-orange-700 dark:text-orange-400">
              NF-e em edição por {lock.bloqueadoPorNome}
            </AlertTitle>
            <AlertDescription className="text-orange-700 dark:text-orange-300 space-y-2">
              <p>
                Esta nota está aberta para edição por outro operador
                {lock.bloqueadoDesde
                  ? ` desde ${new Date(lock.bloqueadoDesde).toLocaleString("pt-BR")}`
                  : ""}
                . Para evitar que duas pessoas alterem a mesma nota ao mesmo tempo, a tela está em
                modo somente leitura e nenhuma gravação será feita.
              </p>
              <p className="text-xs">
                O bloqueio é liberado automaticamente quando o outro operador sai da nota ou após
                3 minutos sem atividade.
              </p>
              <Button variant="outline" size="sm" onClick={() => void lock.recarregar()}>
                <RefreshCw className="h-4 w-4 mr-1" /> Verificar novamente
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Banner de Alerta para NFe Autorizada/Cancelada */}
        {isReadOnly && !bloqueadoPorOutro && (
          <Alert variant={isCancelled ? "destructive" : "default"} className={cn(
            isCancelled ? "" : "border-amber-500 bg-amber-50 dark:bg-amber-950"
          )}>
            <AlertCircle className={cn("h-4 w-4", !isCancelled && "text-amber-600")} />
            <AlertTitle className={cn(!isCancelled && "text-amber-700 dark:text-amber-400")}>
              {isCancelled ? "NF-e Cancelada" : "NF-e Autorizada - Modo Somente Leitura"}
            </AlertTitle>
            <AlertDescription className={cn(!isCancelled && "text-amber-600 dark:text-amber-300")}>
              {isCancelled 
                ? "Esta NF-e foi cancelada e não pode ser alterada."
                : "Esta NF-e foi autorizada e não pode ser editada. Use Carta de Correção para pequenas alterações ou Cancelamento para anular a nota."
              }
            </AlertDescription>
          </Alert>
        )}

        {/* Status Badge and Actions for existing nota */}
        {existingNota && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Status:</span>
                <Badge variant={
                  statusEfetivo === "autorizada" ? "default" :
                  statusEfetivo === "rejeitada" || statusEfetivo === "cancelada" || statusEfetivo === "erro_autorizacao" ? "destructive" :
                  "secondary"
                }>
                  {statusAtualBanco || existingNota.status}
                </Badge>
                {existingNota.numero && (
                  <span className="text-sm font-medium ml-2">
                    Nº {existingNota.numero}
                  </span>
                )}
                {existingNota.protocolo && (
                  <span className="text-xs text-muted-foreground font-mono ml-2">
                    Protocolo: {existingNota.protocolo}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {existingNota.danfe_url && (
                  <Button variant="outline" size="sm" onClick={() => focusNfe.downloadArquivo(existingNota?.uuid_api || `nfe_${id}`, "danfe", id!)}>
                    <Download className="h-4 w-4 mr-1" /> DANFE
                  </Button>
                )}
                {existingNota.xml_url && (
                  <Button variant="outline" size="sm" onClick={() => focusNfe.downloadArquivo(existingNota?.uuid_api || `nfe_${id}`, "xml", id!)}>
                    <Download className="h-4 w-4 mr-1" /> XML
                  </Button>
                )}
              </div>
            </div>
            
            {existingNota.chave_acesso && (
              <div className="text-xs text-muted-foreground font-mono bg-muted/50 p-2 rounded">
                <span className="font-semibold">Chave de Acesso:</span> {existingNota.chave_acesso}
              </div>
            )}

            {existingNota.motivo_status && (() => {
              const motivo = existingNota.motivo_status.toLowerCase();
              const emitenteNota = emitentes.find((e) => e.id === formData.emitente_id);
              const providerNota = (emitenteNota as { api_provider?: string | null } | undefined)?.api_provider;
              const isAcbrNota = providerNota === "acbrapi" || providerNota === "unimake";
              const nomeProvedorNota = providerNota === "unimake" ? "Unimake" : providerNota === "acbrapi" ? "ACBr API" : "Focus NFe";
              const isEmitenteNaoAutorizado =
                motivo.includes("cnpj do emitente não autorizado") ||
                motivo.includes("cnpj do emitente nao autorizado") ||
                motivo.includes("cpf emitente nao cadastrado") ||
                motivo.includes("cpf emitente não cadastrado") ||
                motivo.includes("permissao_negada") ||
                motivo.includes("rejeicao: 621") ||
                motivo.includes("rejeição: 621") ||
                motivo.includes("ie do emitente não cadastrada") ||
                motivo.includes("ie do emitente nao cadastrada");

              const isDestructive =
                existingNota.status === "rejeitada" ||
                existingNota.status === "erro_autorizacao";

              return (
                <Alert variant={
                  existingNota.status === "autorizada" ? "default" :
                  isDestructive ? "destructive" :
                  "default"
                }>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>
                    {isEmitenteNaoAutorizado
                      ? `Emitente não habilitado na ${nomeProvedorNota}`
                      : "Retorno SEFAZ"}
                  </AlertTitle>
                  <AlertDescription className="mt-2 space-y-2">
                    <div className="font-mono text-sm whitespace-pre-wrap break-words">
                      {existingNota.motivo_status}
                    </div>
                    {isEmitenteNaoAutorizado && (
                      <div className="text-sm space-y-1 border-t pt-2 mt-2">
                        <p className="font-semibold">Como resolver:</p>
                        <ol className="list-decimal pl-5 space-y-1">
                          <li>Acesse o painel da {nomeProvedorNota} (mesmo ambiente do emitente — homologação ou produção).</li>
                          <li>Cadastre uma <strong>nova empresa</strong> com o CPF/CNPJ do emitente desta NF-e.</li>
                          <li>Anexe o <strong>certificado digital A1</strong> (.pfx) e informe a senha.</li>
                          <li>Marque a empresa como <strong>habilitada para emissão</strong> de NF-e no ambiente correto.</li>
                          <li>Volte aqui e tente emitir novamente.</li>
                        </ol>
                        <p className="text-xs text-muted-foreground pt-1">
                          Você também pode usar o botão "Verificar habilitação" no cadastro do Emitente NF-e para checar o status na {nomeProvedorNota}.
                        </p>
                      </div>
                    )}
                    <DetalhesErrosSefaz fonte={(existingNota as { erros_api?: unknown }).erros_api} />
                  </AlertDescription>
                </Alert>
              );
            })()}
          </div>
        )}

        {/* Progress Indicator */}
        <Card className="p-4">
          <div className="space-y-4">
            {/* Progress bar */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Progresso:</span>
              <Progress value={overallProgress} className="flex-1" />
              <span className="text-sm font-medium">{overallProgress}%</span>
            </div>

            {/* Tab navigation */}
            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((tab, index) => {
                const Icon = tab.icon;
                const isComplete = tabProgress[tab.id as keyof typeof tabProgress];
                const isActive = currentTab === tab.id;

                return (
                  <div key={tab.id} className="flex items-center">
                    <button
                      onClick={() => setCurrentTab(tab.id)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2 rounded-lg transition-all",
                        isActive 
                          ? "bg-primary text-primary-foreground" 
                          : isComplete 
                            ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" 
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                      )}
                    >
                      <div className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium",
                        isActive 
                          ? "bg-primary-foreground text-primary" 
                          : isComplete 
                            ? "bg-green-500 text-white" 
                            : "bg-background"
                      )}>
                        {isComplete ? <Check className="h-3 w-3" /> : index + 1}
                      </div>
                      <Icon className="h-4 w-4" />
                      <span className="text-sm font-medium hidden sm:inline">{tab.label}</span>
                    </button>
                    {index < TABS.length - 1 && (
                      <ChevronRight className="h-4 w-4 text-muted-foreground mx-1" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Tab Content */}
        <div className="min-h-[400px]">
          {renderCurrentTab()}
        </div>

        {/* Navigation and Actions */}
        <div className="flex items-center justify-between">
          <Button 
            variant="outline" 
            onClick={goToPreviousTab}
            disabled={currentTab === "emitente"}
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Anterior
          </Button>

          <div className="flex gap-4">
            <Button variant="outline" onClick={() => navigate("/notas-fiscais")}>
              Voltar
            </Button>
            
            {/* Ações para NFe Autorizada - Apenas Carta de Correção e Cancelamento */}
            {isAuthorized && (
              <>
                <Button 
                  variant="outline" 
                  onClick={() => navigate(`/notas-fiscais`)}
                  className="gap-2"
                >
                  <FileEdit className="h-4 w-4" />
                  Carta de Correção
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => navigate(`/notas-fiscais`)}
                  className="gap-2"
                >
                  <XCircle className="h-4 w-4" />
                  Cancelar NF-e
                </Button>
              </>
            )}
            
            {/* Ações normais - Apenas para notas não autorizadas/canceladas */}
            {!isReadOnly && (
              <>
                <Button onClick={handleSaveDraft} disabled={isSaving}>
                  <Save className="h-4 w-4 mr-2" />
                  {isSaving ? "Salvando..." : "Salvar Rascunho"}
                </Button>
                {(() => {
                  const emitente = emitentes.find((e) => e.id === formData.emitente_id);
                  const canEmit = isEditing && itens.length > 0 && emitente?.api_configurada && statusEfetivo === "rascunho" && !bloqueadoPorOutro;

                  // Motivo explícito do bloqueio (o botão cinza sem explicação confundia o usuário)
                  const motivo: string | null = canEmit
                    ? null
                    : bloqueadoPorOutro
                      ? `Esta NF-e está sendo editada por ${lock.bloqueadoPorNome}.`
                      : !isEditing
                        ? "Salve o rascunho antes de emitir."
                        : statusEfetivo !== "rascunho"
                          ? "Esta nota não está mais em rascunho (já emitida, cancelada ou em processamento)."
                        : itens.length === 0
                          ? "Adicione pelo menos um item à nota."
                          : !formData.emitente_id
                            ? "Selecione a inscrição do sócio emitente na aba Emitente."
                            : !emitente
                              ? "O emitente vinculado a esta nota não foi encontrado nos Emitentes NF-e."
                              : "Emitente sem API configurada. Configure as credenciais em Emitentes NF-e.";

                  return (
                    <div className="flex flex-col items-end gap-1">
                      <Button
                        onClick={handleEmitirNfe}
                        disabled={!canEmit || isEmitting || focusNfe.isLoading}
                        variant={canEmit ? "default" : "secondary"}
                        title={motivo ?? "Emitir NF-e"}
                      >
                        {isEmitting || focusNfe.isLoading ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4 mr-2" />
                        )}
                        {isEmitting ? "Emitindo..." : focusNfe.status === "processando" ? "Processando..." : "Emitir NF-e"}
                      </Button>
                      {motivo && (
                        <span className="text-xs text-muted-foreground max-w-[18rem] text-right">
                          {motivo}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </>
            )}
          </div>

          <Button 
            variant="outline" 
            onClick={goToNextTab}
            disabled={currentTab === "pagamento"}
          >
            Próximo
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>

        {/* Item Dialog */}
        <Dialog open={isItemDialogOpen} onOpenChange={setIsItemDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedItem ? "Editar Item" : "Adicionar Item"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Produto</Label>
                {(() => {
                  const produtosAtivos = produtos.filter((p) => p.ativo);
                  const produtoAtual = produtos.find((p) => p.id === itemFormData.produto_id);
                  const listaProdutos = produtoAtual && !produtoAtual.ativo
                    ? [produtoAtual, ...produtosAtivos]
                    : produtosAtivos;
                  const labelProduto = produtoAtual
                    ? `${produtoAtual.codigo ? `${produtoAtual.codigo} - ` : ""}${produtoAtual.nome}`
                    : "Selecione um produto";
                  return (
                    <Popover open={produtoPopoverOpen} onOpenChange={setProdutoPopoverOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={produtoPopoverOpen}
                          className="w-full justify-between font-normal"
                        >
                          <span className="truncate">{labelProduto}</span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                        <Command
                          filter={(value, search) => {
                            if (!search) return 1;
                            return value.toLowerCase().includes(search.toLowerCase()) ? 1 : 0;
                          }}
                        >
                          <CommandInput placeholder="Buscar por código ou nome..." />
                          <CommandList>
                            <CommandEmpty>Nenhum produto encontrado.</CommandEmpty>
                            <CommandGroup>
                              {listaProdutos.map((produto) => {
                                const label = `${produto.codigo ? `${produto.codigo} - ` : ""}${produto.nome}`;
                                return (
                                  <CommandItem
                                    key={produto.id}
                                    value={label}
                                    onSelect={() => {
                                      handleProductSelect(produto.id);
                                      setProdutoPopoverOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4",
                                        itemFormData.produto_id === produto.id ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    {label}
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item_codigo">Código</Label>
                  <Input
                    id="item_codigo"
                    value={itemFormData.codigo || ""}
                    onChange={(e) => setItemFormData({ ...itemFormData, codigo: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_ncm">NCM</Label>
                  <Input
                    id="item_ncm"
                    value={itemFormData.ncm || ""}
                    onChange={(e) => setItemFormData({ ...itemFormData, ncm: e.target.value })}
                    maxLength={8}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="item_descricao">Descrição *</Label>
                <Input
                  id="item_descricao"
                  value={itemFormData.descricao || ""}
                  onChange={(e) => setItemFormData({ ...itemFormData, descricao: e.target.value })}
                  maxLength={120}
                />
              </div>

              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item_cfop">CFOP</Label>
                  <ComboboxFilter
                    value={itemFormData.cfop || ""}
                    onValueChange={(value) => setItemFormData({ ...itemFormData, cfop: value })}
                    options={cfops
                      .filter((c) => c.ativo && (formData.operacao === 1 ? c.tipo === "saida" : c.tipo === "entrada"))
                      .map((cfop) => ({
                        value: cfop.codigo,
                        label: `${cfop.codigo} - ${cfop.descricao}`,
                      }))}
                    placeholder="CFOP"
                    searchPlaceholder="Buscar..."
                    emptyText="Nenhum"
                    allLabel="Todos"
                    popoverWidth="w-[400px]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_unidade">Unidade</Label>
                  <Input
                    id="item_unidade"
                    value={itemFormData.unidade || ""}
                    disabled
                    title="Unidade vinculada ao produto selecionado"
                    className="bg-muted cursor-not-allowed"
                    maxLength={6}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_quantidade">Quantidade</Label>
                  <QuantityInput
                    id="item_quantidade"
                    value={itemFormData.quantidade}
                    onChange={(value) => setItemFormData({ ...itemFormData, quantidade: value ?? 0 })}
                    decimals={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_valor_unitario">Valor Unitário</Label>
                  <CurrencyInput
                    id="item_valor_unitario"
                    value={itemFormData.valor_unitario}
                    onChange={(value) => setItemFormData({ ...itemFormData, valor_unitario: value ?? 0 })}
                    decimals={2}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item_valor_desconto">Desconto</Label>
                  <CurrencyInput
                    id="item_valor_desconto"
                    value={itemFormData.valor_desconto}
                    onChange={(value) => setItemFormData({ ...itemFormData, valor_desconto: value ?? 0 })}
                    decimals={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_valor_total">Valor Total</Label>
                  <CurrencyInput
                    id="item_valor_total"
                    value={itemFormData.valor_total}
                    onChange={() => {}}
                    decimals={2}
                    disabled
                    className="bg-muted"
                  />
                </div>
              </div>

              <Separator />
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Tributação</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleCalculateTaxes(false)}
                  className="gap-2"
                >
                  <Calculator className="h-4 w-4" />
                  Calcular Impostos
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item_cst_icms">CST ICMS</Label>
                  <Select isSearchable
                    value={itemFormData.cst_icms || undefined}
                    onValueChange={(value) => {
                      setItemFormData({ ...itemFormData, cst_icms: value });
                      setImpostosEditadosManualmente(true);
                    }}
                  >
                    <SelectTrigger id="item_cst_icms"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {getCstIcmsOptions(emitentes.find((e) => e.id === formData.emitente_id)?.crt).map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_aliq_icms">Alíq. ICMS (%)</Label>
                  <CurrencyInput
                    id="item_aliq_icms"
                    value={itemFormData.aliq_icms}
                    onChange={(value) => {
                      setItemFormData({ ...itemFormData, aliq_icms: value ?? 0 });
                      setImpostosEditadosManualmente(true);
                    }}
                    decimals={2}
                    prefix=""
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item_cst_pis">CST PIS</Label>
                  <Select isSearchable
                    value={itemFormData.cst_pis || undefined}
                    onValueChange={(value) => {
                      setItemFormData({ ...itemFormData, cst_pis: value });
                      setImpostosEditadosManualmente(true);
                    }}
                  >
                    <SelectTrigger id="item_cst_pis"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {CST_PIS_COFINS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_aliq_pis">Alíq. PIS (%)</Label>
                  <CurrencyInput
                    id="item_aliq_pis"
                    value={itemFormData.aliq_pis}
                    onChange={(value) => {
                      setItemFormData({ ...itemFormData, aliq_pis: value ?? 0 });
                      setImpostosEditadosManualmente(true);
                    }}
                    decimals={2}
                    prefix=""
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_cst_cofins">CST COFINS</Label>
                  <Select isSearchable
                    value={itemFormData.cst_cofins || undefined}
                    onValueChange={(value) => {
                      setItemFormData({ ...itemFormData, cst_cofins: value });
                      setImpostosEditadosManualmente(true);
                    }}
                  >
                    <SelectTrigger id="item_cst_cofins"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {CST_PIS_COFINS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_aliq_cofins">Alíq. COFINS (%)</Label>
                  <CurrencyInput
                    id="item_aliq_cofins"
                    value={itemFormData.aliq_cofins}
                    onChange={(value) => {
                      setItemFormData({ ...itemFormData, aliq_cofins: value ?? 0 });
                      setImpostosEditadosManualmente(true);
                    }}
                    decimals={2}
                    prefix=""
                  />
                </div>
              </div>

              <Separator className="my-4" />
              <p className="text-sm font-medium">Reforma Tributária (NT 2025.002)</p>
              <p className="text-xs text-muted-foreground mb-3">IBS, CBS e IS - Vigência a partir de 2026</p>

              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item_cst_ibs">CST IBS</Label>
                  <Select isSearchable
                    value={itemFormData.cst_ibs || undefined}
                    onValueChange={(value) => {
                      setItemFormData({ ...itemFormData, cst_ibs: value });
                      setImpostosEditadosManualmente(true);
                    }}
                  >
                    <SelectTrigger id="item_cst_ibs"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {CST_IBS_CBS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_aliq_ibs">Alíq. IBS (%)</Label>
                  <CurrencyInput
                    id="item_aliq_ibs"
                    value={itemFormData.aliq_ibs}
                    onChange={(value) => {
                      setItemFormData({ ...itemFormData, aliq_ibs: value ?? 0 });
                      setImpostosEditadosManualmente(true);
                    }}
                    decimals={2}
                    prefix=""
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_cst_cbs">CST CBS</Label>
                  <Select isSearchable
                    value={itemFormData.cst_cbs || undefined}
                    onValueChange={(value) => {
                      setItemFormData({ ...itemFormData, cst_cbs: value });
                      setImpostosEditadosManualmente(true);
                    }}
                  >
                    <SelectTrigger id="item_cst_cbs"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {CST_IBS_CBS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_aliq_cbs">Alíq. CBS (%)</Label>
                  <CurrencyInput
                    id="item_aliq_cbs"
                    value={itemFormData.aliq_cbs}
                    onChange={(value) => {
                      setItemFormData({ ...itemFormData, aliq_cbs: value ?? 0 });
                      setImpostosEditadosManualmente(true);
                    }}
                    decimals={2}
                    prefix=""
                  />
                </div>
              </div>


              <div className="grid grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="item_cst_is">CST IS</Label>
                  <Select isSearchable
                    value={itemFormData.cst_is || undefined}
                    onValueChange={(value) => {
                      setItemFormData({ ...itemFormData, cst_is: value });
                      setImpostosEditadosManualmente(true);
                    }}
                  >
                    <SelectTrigger id="item_cst_is"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {CST_IS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_aliq_is">Alíq. IS (%)</Label>
                  <CurrencyInput
                    id="item_aliq_is"
                    value={itemFormData.aliq_is}
                    onChange={(value) => {
                      setItemFormData({ ...itemFormData, aliq_is: value ?? 0 });
                      setImpostosEditadosManualmente(true);
                    }}
                    decimals={2}
                    prefix=""
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_cclass_trib_ibs">Cód. Class. IBS</Label>
                  <Select isSearchable
                    value={itemFormData.cclass_trib_ibs || ""}
                    onValueChange={(value) => setItemFormData({ ...itemFormData, cclass_trib_ibs: value })}
                  >
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {getClassificacoesPorCst(itemFormData.cst_ibs).map((c) => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item_cclass_trib_cbs">Cód. Class. CBS</Label>
                  <Select isSearchable
                    value={itemFormData.cclass_trib_cbs || ""}
                    onValueChange={(value) => setItemFormData({ ...itemFormData, cclass_trib_cbs: value })}
                  >
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {getClassificacoesPorCst(itemFormData.cst_cbs).map((c) => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsItemDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSaveItem}>
                {selectedItem ? "Atualizar" : "Adicionar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Emission Progress Dialog */}
        <Dialog open={isEmissionDialogOpen} onOpenChange={handleCloseEmissionDialog}>
          <DialogContent className="sm:max-w-lg grid-cols-[minmax(0,1fr)] overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {emissionStatus.step === "success" ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : emissionStatus.step === "error" ? (
                  <XCircle className="h-5 w-5 text-destructive" />
                ) : (
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                )}
                Emissão de NF-e
              </DialogTitle>
              <DialogDescription>
                Acompanhe o progresso da emissão da nota fiscal
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-md border bg-muted/40 p-3 text-sm space-y-1 min-w-0 w-full">
              <div className="flex justify-between items-center gap-2 min-w-0">
                <span className="text-muted-foreground shrink-0">Nota</span>
                <span className="font-semibold truncate">
                  Nº {existingNota?.numero ?? "—"}{existingNota?.serie ? ` · Série ${existingNota.serie}` : ""}
                </span>
              </div>
              <div className="flex justify-between items-center gap-2 min-w-0">
                <span className="text-muted-foreground shrink-0">Destinatário</span>
                <span className="font-medium text-right truncate min-w-0 flex-1" title={formData.dest_nome}>
                  {formData.dest_nome || "—"}
                </span>
              </div>
            </div>



            <div className="space-y-6 py-4">
              {/* Progress bar */}
              <div className="space-y-2">
                <Progress value={emissionStatus.progress} />
                <p className="text-sm text-center text-muted-foreground">
                  {emissionStatus.progress}%
                </p>
              </div>

              {/* Steps */}
              <div className="space-y-3">
                {[
                  { step: "validating" as EmissionStep, label: "Validando dados" },
                  { step: "mapping" as EmissionStep, label: "Preparando documento" },
                  { step: "sending" as EmissionStep, label: "Enviando para SEFAZ" },
                  { step: "processing" as EmissionStep, label: "Aguardando retorno" },
                ].map(({ step, label }) => {
                  const status = getStepStatus(step);
                  return (
                    <div key={step} className="flex items-center gap-3">
                      <div className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center",
                        status === "completed" && "bg-green-500 text-white",
                        status === "active" && "bg-primary text-primary-foreground",
                        status === "pending" && "bg-muted text-muted-foreground",
                        status === "error" && "bg-destructive text-destructive-foreground"
                      )}>
                        {status === "completed" ? (
                          <Check className="h-3 w-3" />
                        ) : status === "active" ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : status === "error" ? (
                          <XCircle className="h-3 w-3" />
                        ) : (
                          <span className="text-xs">•</span>
                        )}
                      </div>
                      <span className={cn(
                        "text-sm",
                        status === "active" && "font-medium",
                        status === "pending" && "text-muted-foreground"
                      )}>
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Status message */}
              <div className="pt-2">
                {emissionStatus.step === "success" && (
                  <Alert className="border-green-500 bg-green-50 dark:bg-green-950">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertTitle className="text-green-600">NF-e Autorizada!</AlertTitle>
                    <AlertDescription>
                      {emissionStatus.details || "A nota fiscal foi autorizada com sucesso pela SEFAZ."}
                    </AlertDescription>
                  </Alert>
                )}
                {emissionStatus.step === "error" && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertTitle>Erro na Emissão</AlertTitle>
                    <AlertDescription>
                      <div className="space-y-1">
                        <p>{emissionStatus.message}</p>
                        {emissionStatus.details && (
                          <ul className="list-disc pl-4 space-y-1 text-xs max-h-48 overflow-y-auto">
                            {emissionStatus.details.split("\n").filter(Boolean).map((linha) => (
                              <li key={linha}>{linha}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                )}
                {emissionStatus.step !== "success" && emissionStatus.step !== "error" && emissionStatus.step !== "idle" && (
                  <p className="text-sm text-center text-muted-foreground">
                    {emissionStatus.message}
                  </p>
                )}
              </div>
            </div>

            <DialogFooter>
              {(emissionStatus.step === "success" || emissionStatus.step === "error") && (
                <Button onClick={handleCloseEmissionDialog}>
                  Fechar
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <ValidacaoIbsCbsDialog
          open={focusNfe.ibsCbsIssues.length > 0}
          onOpenChange={(open) => { if (!open) focusNfe.clearIbsCbsIssues(); }}
          issues={focusNfe.ibsCbsIssues}
        />
      </div>
    </AppLayout>
  );
}
