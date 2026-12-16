import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { carregarVendasDiretas, lerTodasPaginas, type VendaDiretaRow } from "@/lib/vendasDiretasRelatorio";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ComboboxFilter } from "@/components/ui/combobox-filter";
import { useSafras } from "@/hooks/useSafras";
import { useProdutos } from "@/hooks/useProdutos";
import { useSilos } from "@/hooks/useSilos";
import { useAllInscricoes } from "@/hooks/useAllInscricoes";
import { useClientesFornecedores } from "@/hooks/useClientesFornecedores";
import { useGranjas } from "@/hooks/useGranjas";
import { useLocaisEntrega, useLocalSede } from "@/hooks/useLocaisEntrega";
import { useProdutores } from "@/hooks/useProdutores";
import { useLavouras } from "@/hooks/useLavouras";
import { fetchCustosLavouraSafra } from "@/hooks/useCustosLavoura";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { FileDown, Loader2 } from "lucide-react";
import {
  gerarExtratoProdutorPdf,
  gerarRelatorioColheitasPdf,
  gerarRelatorioVendasPdf,
  gerarResumoProdutorPdf,
  gerarColheitaDiariaPdf,
  gerarEntregaVariedadePdf,
  gerarResumoColheitaLavouraPdf,
  gerarExtratoDepositosProdutorPdf,
  gerarExtratoMovimentacaoPdf,
  gerarExtratoVendaProducaoPdf,
  gerarCustosLavouraPdf,
  type ExtratoMovRow,
  type ExtratoData,
  type RelColheita,
  type RelContratoVenda,
  type RelExtratoVendaRow,
  type RelColheitaDiariaRow,
  type RelEntregaVariedadeRow,
  type RelResumoColheitaRow,
  type RelExtratoDepRow,
  type ResumoProdutorRow,
  type RelCustoLavoura,
} from "@/lib/relatoriosPdf";

import {
  gerarDemonstrativoGerencialPdf,
  gerarDrePdf,
  gerarBensMoveisPdf,
  gerarExtratoCfPdf,
  type DemonstrativoGerencialData,
  type DreReportData,
  type ExtratoCfItem,
} from "@/lib/relatoriosGestao";
import {
  gerarSaldoDisponivelPdf,
  gerarDepositosGeralPdf,
  gerarResumoProdutoresLocalPdf,
  type SaldoDisponivelRow,
  type DepositoRow,
  type ResumoLocalRow,
} from "@/lib/relatoriosEstoque";

import { captureNextRelatorio, cancelPendingCapture, setPendingSheets, type RelatorioPayload, type RelatorioSheet } from "@/lib/relatorioViewer";
import { gerarVendasSemContratoPdf } from "@/lib/vendasDiretasPdf";
import { loadPdfBrand } from "@/lib/pdfBrand";
import { PreviewRelatorioDialog } from "./PreviewRelatorioDialog";

export type TipoRelatorio = "extrato" | "extrato_movimentacao" | "resumo_produtor" | "colheitas" | "colheita_diaria" | "entrega_variedade" | "resumo_colheita_lavoura" | "custos_lavoura" | "extrato_depositos" | "vendas" | "vendas_sem_contrato" | "extrato_venda_producao" | "demonstrativo_gerencial" | "dre" | "bens_moveis" | "saldo_disponivel" | "depositos_geral" | "resumo_local" | "extrato_cf";

/** Opções do filtro "Tipo de operação" do Extrato do Produtor / Movimentação. */
const OPERACOES_EXTRATO: { value: string; label: string; ops: ExtratoMovRow["operacao"][] }[] = [
  { value: "deposito", label: "Depósitos", ops: ["deposito"] },
  { value: "transferencias", label: "Transferências (entrada e saída)", ops: ["transf_entrada", "transf_saida"] },
  { value: "transf_entrada", label: "Transferências - Entrada", ops: ["transf_entrada"] },
  { value: "transf_saida", label: "Transferências - Saída", ops: ["transf_saida"] },
  { value: "devolucao", label: "Devoluções", ops: ["devolucao"] },
  { value: "venda", label: "Vendas", ops: ["venda"] },
  { value: "compra", label: "Compras", ops: ["compra"] },
];


interface Props {
  tipo: TipoRelatorio;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RelatorioDialog({ tipo, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const [safraId, setSafraId] = useState("");
  const [inscricaoId, setInscricaoId] = useState("");
  const [operacaoFiltro, setOperacaoFiltro] = useState("");
  const [produtorId, setProdutorId] = useState("");
  const [produtoId, setProdutoId] = useState("");
  const [siloId, setSiloId] = useState("");
  const [compradorId, setCompradorId] = useState("");
  const [granjaId, setGranjaId] = useState("");
  const [localEntregaId, setLocalEntregaId] = useState("");
  const [lavouraId, setLavouraId] = useState("");
  const [clienteFornecedorId, setClienteFornecedorId] = useState("");
  const [tipoExtratoCf, setTipoExtratoCf] = useState<"ambos" | "receber" | "pagar">("ambos");
  const [dataInicial, setDataInicial] = useState("");
  const [dataFinal, setDataFinal] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState("ambos");
  const [tipoProdutorFiltro, setTipoProdutorFiltro] = useState("todos");
  const [modoBensMoveis, setModoBensMoveis] = useState("geral_discriminado");
  const [vendasOrientacao, setVendasOrientacao] = useState<"portrait" | "landscape">("landscape");
  const [vendasTamanho, setVendasTamanho] = useState<"a4" | "a3" | "letter" | "legal">("a4");
  const [loading, setLoading] = useState(false);
  const [loadingProdutoresSafra, setLoadingProdutoresSafra] = useState(false);
  const [inscricaoIdsComMovimento, setInscricaoIdsComMovimento] = useState<Set<string>>(new Set());
  const [previewPayload, setPreviewPayload] = useState<RelatorioPayload | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (open) loadPdfBrand().catch(() => {});
  }, [open]);


  const { data: safras } = useSafras();
  const { data: produtos } = useProdutos();
  const { data: silos } = useSilos();
  const { data: inscricoes } = useAllInscricoes();
  const { data: produtoresList } = useProdutores();
  const { data: clientes } = useClientesFornecedores();
  const { data: granjas } = useGranjas();
  const { data: locaisEntrega } = useLocaisEntrega();
  const { data: lavouras } = useLavouras();
  const { data: localSede } = useLocalSede();
  const tenantSedeNome = localSede?.nome ?? "Sede";

  // Efeito para definir a granja padrão
  useEffect(() => {
    if (granjas && granjas.length > 0 && !granjaId) {
      const principal = granjas.find(g => g.is_principal);
      if (principal) {
        setGranjaId(principal.id);
      } else {
        // Fallback: ordenar por data de criação
        const sortedGranjas = [...granjas].sort((a, b) => 
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        setGranjaId(sortedGranjas[0].id);
      }
    }
  }, [granjas, granjaId]);

  const compradores = clientes?.filter(c => c.tipo === "cliente" || c.tipo === "ambos") || [];

  useEffect(() => {
    if (tipo !== "extrato" || !safraId) {
      setInscricaoIdsComMovimento(new Set());
      if (tipo === "extrato") setInscricaoId("");
      return;
    }

    let ativo = true;
    setLoadingProdutoresSafra(true);

    const adicionarId = (ids: Set<string>, id: string | null | undefined) => {
      if (id) ids.add(id);
    };

    const carregarProdutoresComMovimento = async () => {
      const [colheitasRes, transferenciasRes, devolucoesRes, notasDepositoRes, comprasRes, contratosRes] = await Promise.all([
        supabase.from("colheitas").select("inscricao_produtor_id").eq("safra_id", safraId),
        supabase.from("transferencias_deposito").select("inscricao_origem_id, inscricao_destino_id").eq("safra_id", safraId),
        supabase.from("devolucoes_deposito").select("inscricao_produtor_id").eq("safra_id", safraId).neq("status", "cancelada"),
        supabase.from("notas_deposito_emitidas").select("inscricao_produtor_id").eq("safra_id", safraId),
        supabase.from("compras_cereais").select("inscricao_comprador_id").eq("safra_id", safraId),
        supabase.from("contratos_venda").select("inscricao_produtor_id").eq("safra_id", safraId),
      ]);

      const erro = colheitasRes.error || transferenciasRes.error || devolucoesRes.error || notasDepositoRes.error || comprasRes.error || contratosRes.error;
      if (erro) throw erro;

      const ids = new Set<string>();
      (colheitasRes.data || []).forEach((row) => adicionarId(ids, row.inscricao_produtor_id));
      (transferenciasRes.data || []).forEach((row) => {
        adicionarId(ids, row.inscricao_origem_id);
        adicionarId(ids, row.inscricao_destino_id);
      });
      (devolucoesRes.data || []).forEach((row) => adicionarId(ids, row.inscricao_produtor_id));
      (notasDepositoRes.data || []).forEach((row) => adicionarId(ids, row.inscricao_produtor_id));
      (comprasRes.data || []).forEach((row) => {
        adicionarId(ids, row.inscricao_comprador_id);
      });
      (contratosRes.data || []).forEach((row) => adicionarId(ids, row.inscricao_produtor_id));

      if (ativo) {
        setInscricaoIdsComMovimento(ids);
        setInscricaoId((atual) => (atual && ids.has(atual) ? atual : ""));
      }
    };

    carregarProdutoresComMovimento()
      .catch((err: Error) => {
        if (!ativo) return;
        setInscricaoIdsComMovimento(new Set());
        setInscricaoId("");
        toast({
          title: "Erro ao carregar produtores",
          description: err.message,
          variant: "destructive",
        });
      })
      .finally(() => {
        if (ativo) setLoadingProdutoresSafra(false);
      });

    return () => {
      ativo = false;
    };
  }, [tipo, safraId]);

  const produtoresExtratoOptions = (inscricoes || [])
    .filter((inscricao) => inscricaoIdsComMovimento.has(inscricao.id))
    .slice()
    .sort((a, b) => {
      const nomeA = (a.produtores?.nome || a.inscricao_estadual || "").toLocaleLowerCase("pt-BR");
      const nomeB = (b.produtores?.nome || b.inscricao_estadual || "").toLocaleLowerCase("pt-BR");
      const cmp = nomeA.localeCompare(nomeB, "pt-BR", { sensitivity: "base" });
      if (cmp !== 0) return cmp;
      return (a.inscricao_estadual || "").localeCompare(b.inscricao_estadual || "", "pt-BR");
    })
    .map((inscricao) => ({
      value: inscricao.id,
      label: `${inscricao.nome?.trim() || inscricao.produtores?.nome || inscricao.inscricao_estadual || "Sem nome"} - IE: ${inscricao.inscricao_estadual || "-"}`,
    }));

  const titulos: Record<TipoRelatorio, string> = {
    extrato: "Extrato do Produtor",
    extrato_movimentacao: "Extrato de Movimentação",
    resumo_produtor: "Resumo do Produtor",
    colheitas: "Relatório de Colheitas",
    colheita_diaria: "Colheita Diária",
    entrega_variedade: "Entrega por Variedade",

    resumo_colheita_lavoura: "Resumo da Colheita por Lavoura",
    custos_lavoura: "Custos da Lavoura",
    extrato_depositos: "Extrato de Depósitos por Produtor",
    vendas: "Relatório de Vendas (com contrato)",
    vendas_sem_contrato: "Relatório de Vendas Sem Contrato",
    extrato_venda_producao: "Extrato Venda da Produção",

    demonstrativo_gerencial: "Demonstrativo Gerencial",
    dre: "DRE - Demonstrativo de Resultado",
    bens_moveis: "Despesas com Bens Móveis",
    saldo_disponivel: "Saldo Disponível - Estoque Geral",
    depositos_geral: "Notas de Depósito",
    resumo_local: "Resumo Produtores por Local",
    extrato_cf: "Extrato de Contas (Cliente/Fornecedor)",
  };

  const gerarRelatorio = async () => {
    if (dataInicial && dataFinal && new Date(dataInicial) > new Date(dataFinal)) {
      toast({
        title: "Período inválido",
        description: "A data inicial não pode ser maior que a data final.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    setPreviewOpen(false);
    setPreviewPayload(null);
    const capture = captureNextRelatorio();
    try {
      if (tipo === "extrato") await gerarExtratoMovimentacao("EXTRATO DE PRODUTOR");
      else if (tipo === "extrato_movimentacao") await gerarExtratoMovimentacao();
      else if (tipo === "resumo_produtor") await gerarResumoProdutor();
      else if (tipo === "colheitas") await gerarColheitas();
      else if (tipo === "colheita_diaria") await gerarColheitaDiaria();
      else if (tipo === "entrega_variedade") await gerarEntregaVariedade();
      else if (tipo === "resumo_colheita_lavoura") await gerarResumoColheitaLavoura();
      else if (tipo === "custos_lavoura") await gerarCustosLavoura();
      else if (tipo === "extrato_depositos") await gerarExtratoDepositos();


      else if (tipo === "vendas") await gerarVendas();
      else if (tipo === "vendas_sem_contrato") await gerarVendasSemContrato();
      else if (tipo === "extrato_venda_producao") await gerarExtratoVendaProducao();
      else if (tipo === "demonstrativo_gerencial") await gerarDemonstrativo();
      else if (tipo === "dre") await gerarDre();
      else if (tipo === "bens_moveis") await gerarBensMoveis();
      else if (tipo === "saldo_disponivel") await gerarSaldoDisponivel();
      else if (tipo === "depositos_geral") await gerarDepositos();
      else if (tipo === "resumo_local") await gerarResumoLocal();
      else if (tipo === "extrato_cf") await gerarExtratoCf();

      // Aguarda o payload entregue por qualquer gerador (com timeout de segurança)
      const payload = await Promise.race([
        capture,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
      ]);
      if (payload) {
        setPreviewPayload(payload);
        onOpenChange(false);
        setPreviewOpen(true);
      } else {
        cancelPendingCapture();
      }
    } catch (err: any) {
      cancelPendingCapture();
      toast({ title: "Erro ao gerar relatório", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const colheitasSelect = `
    data_colheita,
    peso_bruto,
    peso_tara,
    producao_kg,
    umidade,
    impureza,
    kg_desconto_total,
    producao_liquida_kg,
    total_sacos,
    ph,
    ph_corrigido,
    placas(placa),
    variedade:produtos!colheitas_variedade_id_fkey(nome),
    inscricao_produtor:inscricoes_produtor!colheitas_inscricao_produtor_id_fkey(
      produtores:produtor_id(nome)
    ),
    controle_lavoura:controle_lavouras!colheitas_controle_lavoura_id_fkey(
      lavouras(nome)
    ),
    local_entrega:locais_entrega!colheitas_local_entrega_terceiro_id_fkey(nome)
  `;

  // ========== SALDO DISPONÍVEL ==========
  const gerarSaldoDisponivel = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    const safra = safras?.find(s => s.id === safraId);

    // Get all inscricoes with tipo de contrato
    const { data: allInscricoes, error: inscError } = await supabase
      .from("inscricoes_produtor")
      .select("id, inscricao_estadual, granja, tipo, produtores:produtor_id(nome)")
      .eq("ativa", true);

    if (inscError) throw inscError;
    if (!allInscricoes || allInscricoes.length === 0) { toast({ title: "Sem dados", description: "Nenhuma inscrição encontrada." }); return; }

    // Filter by tipo de contrato da inscrição
    let filteredInscricoes = allInscricoes as any[];
    if (tipoProdutorFiltro !== "todos") {
      filteredInscricoes = filteredInscricoes.filter(i => i.tipo === tipoProdutorFiltro);
    }

    const inscricaoIds = filteredInscricoes.map(i => i.id);
    if (inscricaoIds.length === 0) { toast({ title: "Sem dados", description: "Nenhum produtor encontrado com o filtro selecionado." }); return; }

    // Fetch all data for the safra (without .in() filter to avoid URL length limits)
    const [colheitasRes, trDepRes, devRes, comprasRes] = await Promise.all([
      supabase.from("colheitas").select("inscricao_produtor_id, producao_liquida_kg, tipo_colheita, local_entrega_terceiro_id, local_entrega:locais_entrega!colheitas_local_entrega_terceiro_id_fkey(nome)").eq("safra_id", safraId),
      supabase.from("transferencias_deposito").select("inscricao_origem_id, inscricao_destino_id, quantidade_kg").eq("safra_id", safraId),
      supabase.from("devolucoes_deposito").select("inscricao_produtor_id, inscricao_recebe_taxa_id, quantidade_kg, kg_taxa_armazenagem").eq("safra_id", safraId).neq("status", "cancelada"),
      supabase.from("compras_cereais").select("inscricao_vendedor_id, inscricao_comprador_id, quantidade_kg").eq("safra_id", safraId),
    ]);

    // Local de entrega predominante por inscrição (nome real; fallback = sede do tenant)
    const localPorInscricao: Record<string, string> = {};
    // Id do local predominante (null = sede do tenant)
    const localIdPorInscricao: Record<string, string | null> = {};
    (colheitasRes.data || []).forEach((c: any) => {
      if (!c.inscricao_produtor_id) return;
      if (!localPorInscricao[c.inscricao_produtor_id]) {
        localPorInscricao[c.inscricao_produtor_id] = c.local_entrega?.nome || tenantSedeNome;
        localIdPorInscricao[c.inscricao_produtor_id] = c.local_entrega_terceiro_id || null;
      }
    });



    // Fetch vendas (remessas via contratos)
    const { data: contratosVenda } = await supabase
      .from("contratos_venda")
      .select("id, inscricao_produtor_id")
      .eq("safra_id", safraId);

    let vendasMap: Record<string, number> = {};
    if (contratosVenda && contratosVenda.length > 0) {
      const contratoIds = contratosVenda.map(c => c.id);
      const { data: remessas } = await supabase
        .from("remessas_venda")
        .select("contrato_venda_id, kg_remessa")
        .in("contrato_venda_id", contratoIds)
        .neq("status", "cancelada");

      if (remessas) {
        const contratoInscricaoMap: Record<string, string> = {};
        contratosVenda.forEach(c => {
          if (c.inscricao_produtor_id) contratoInscricaoMap[c.id] = c.inscricao_produtor_id;
        });
        remessas.forEach(r => {
          const inscId = contratoInscricaoMap[r.contrato_venda_id];
          if (inscId) vendasMap[inscId] = (vendasMap[inscId] || 0) + (r.kg_remessa || 0);
        });
      }
    }

    // Use Set for fast lookup
    const inscricaoSet = new Set(inscricaoIds);

    // Aggregate by inscricao
    const rowMap: Record<string, SaldoDisponivelRow> = {};

    const getRow = (inscId: string): SaldoDisponivelRow => {
      if (!rowMap[inscId]) {
        const insc = filteredInscricoes.find(i => i.id === inscId);
        rowMap[inscId] = {
          produtor_nome: insc?.produtores?.nome || insc?.inscricao_estadual || "-",
          inscricao_estadual: insc?.inscricao_estadual || "-",
          local_entrega: localPorInscricao[inscId] || tenantSedeNome,

          tipo: "INDUST",
          depositos_kg: 0, compras_kg: 0, vendas_kg: 0,
          devolucoes_kg: 0, tr_saida_kg: 0, tr_entrada_kg: 0,
          notas_deposito_kg: 0, saldo_kg: 0,
        };
      }
      return rowMap[inscId];
    };

    // Colheitas
    (colheitasRes.data || []).forEach((c: any) => {
      if (!inscricaoSet.has(c.inscricao_produtor_id)) return;
      const row = getRow(c.inscricao_produtor_id);
      row.depositos_kg += (c.producao_liquida_kg || 0);
      if (c.tipo_colheita === "semente") row.tipo = "SEMENT";
    });

    // Transferências
    (trDepRes.data || []).forEach((t: any) => {
      if (inscricaoSet.has(t.inscricao_origem_id)) {
        getRow(t.inscricao_origem_id).tr_saida_kg += (t.quantidade_kg || 0);
      }
      if (inscricaoSet.has(t.inscricao_destino_id)) {
        getRow(t.inscricao_destino_id).tr_entrada_kg += (t.quantidade_kg || 0);
      }
    });

    // Devoluções
    (devRes.data || []).forEach((d: any) => {
      if (!inscricaoSet.has(d.inscricao_produtor_id)) return;
      getRow(d.inscricao_produtor_id).devolucoes_kg += (d.quantidade_kg || 0);
      // Entr.Arm. = kg de taxa de armazenagem creditados ao SÓCIO que recebe
      if (d.inscricao_recebe_taxa_id && inscricaoSet.has(d.inscricao_recebe_taxa_id)) {
        getRow(d.inscricao_recebe_taxa_id).notas_deposito_kg += (d.kg_taxa_armazenagem || 0);
      }
    });

    // Compras (as buyer = adds stock, as seller = removes stock)
    (comprasRes.data || []).forEach((c: any) => {
      if (inscricaoSet.has(c.inscricao_comprador_id)) {
        getRow(c.inscricao_comprador_id).compras_kg += (c.quantidade_kg || 0);
      }
    });

    // Vendas
    Object.entries(vendasMap).forEach(([inscId, kg]) => {
      if (inscricaoSet.has(inscId)) {
        getRow(inscId).vendas_kg += kg;
      }
    });

    // Calculate saldo
    Object.values(rowMap).forEach(row => {
      row.depositos_kg = Math.round(row.depositos_kg);
      row.compras_kg = Math.round(row.compras_kg);
      row.vendas_kg = Math.round(row.vendas_kg);
      row.devolucoes_kg = Math.round(row.devolucoes_kg);
      row.tr_saida_kg = Math.round(row.tr_saida_kg);
      row.tr_entrada_kg = Math.round(row.tr_entrada_kg);
      row.notas_deposito_kg = Math.round(row.notas_deposito_kg);
      row.saldo_kg = row.depositos_kg + row.compras_kg - row.vendas_kg - row.devolucoes_kg - row.tr_saida_kg + row.tr_entrada_kg - row.notas_deposito_kg;
    });

    // Filtro por Local de Entrega (vazio = todos)
    const localSelecionado = localEntregaId ? locaisEntrega?.find(l => l.id === localEntregaId) : undefined;
    const entriesFiltradas = Object.entries(rowMap).filter(([inscId]) => {
      if (!localEntregaId) return true;
      const localId = localIdPorInscricao[inscId] ?? null;
      // Sede: inscrições do próprio local OU sem local de terceiro (dados legados)
      if (localSelecionado?.is_sede) return localId === localEntregaId || localId === null;
      return localId === localEntregaId;
    });

    const rows = entriesFiltradas.map(([, r]) => r).sort((a, b) => a.produtor_nome.localeCompare(b.produtor_nome));
    if (rows.length === 0) { toast({ title: "Sem dados" }); return; }


    const tipoEntregaLabel: Record<string, string> = {
      "todos": "Todos",
      "1": "Parceria",
      "2": "Arrendamento",
      "3": "Terceiros",
    };


    setPendingSheets([{
      name: "Saldo Disponível",
      header: ["Produtor", "IE", "Local", "Tipo", "Depósitos (kg)", "Compras (kg)", "Vendas (kg)", "Devoluções (kg)", "Transf. Saída (kg)", "Transf. Entrada (kg)", "Notas Depósito (kg)", "Saldo (kg)"],
      rows: rows.map(r => [r.produtor_nome, r.inscricao_estadual || "-", r.local_entrega, r.tipo, r.depositos_kg, r.compras_kg, r.vendas_kg, r.devolucoes_kg, r.tr_saida_kg, r.tr_entrada_kg, r.notas_deposito_kg, r.saldo_kg]),

    }]);

    gerarSaldoDisponivelPdf({
      safraNome: safra?.nome || "-",
      tipoEntrega: tipoEntregaLabel[tipoProdutorFiltro] || "Todos",
      localEntrega: localSelecionado?.nome || "Todos",
      pesoSaco: 60,
      rows,
    });

  };

  // ========== DEPÓSITOS GERAL ==========
  const gerarDepositos = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    const safra = safras?.find(s => s.id === safraId);
    const produto = produtoId ? produtos?.find(p => p.id === produtoId) : null;

    let query = supabase
      .from("notas_deposito_emitidas")
      .select(`
        data_emissao, quantidade_kg, status,
        inscricao_produtor:inscricoes_produtor!notas_deposito_emitidas_inscricao_produtor_id_fkey(
          inscricao_estadual,
          produtores:produtor_id(nome)
        ),
        produto:produtos!notas_deposito_emitidas_produto_id_fkey(nome),
        nota_fiscal:notas_fiscais!notas_deposito_emitidas_nota_fiscal_id_fkey(numero)
      `)
      .eq("safra_id", safraId);
    if (produtoId) query = query.eq("produto_id", produtoId);
    const { data, error } = await query.order("data_emissao");
    if (error) throw error;
    if (!data || data.length === 0) { toast({ title: "Sem dados" }); return; }

    const rows: DepositoRow[] = (data as any[]).map(n => ({
      produtor_nome: n.inscricao_produtor?.produtores?.nome || "-",
      inscricao_estadual: n.inscricao_produtor?.inscricao_estadual || "-",
      data_emissao: n.data_emissao,
      quantidade_kg: n.quantidade_kg || 0,
      nota_fiscal: n.nota_fiscal?.numero?.toString() || null,
      status: n.status,
      produto_nome: n.produto?.nome || null,
    }));

    setPendingSheets([{
      name: "Depósitos",
      header: ["Data", "Produtor", "IE", "Produto", "Qtd (kg)", "NF", "Status"],
      rows: rows.map(r => [r.data_emissao ?? "", r.produtor_nome, r.inscricao_estadual, r.produto_nome ?? "", r.quantidade_kg, r.nota_fiscal ?? "", r.status ?? ""]),
    }]);
    gerarDepositosGeralPdf({ safraNome: safra?.nome || "-", produtoNome: produto?.nome || null, rows });
  };

  // ========== RESUMO POR LOCAL ==========
  const gerarResumoLocal = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    const safra = safras?.find(s => s.id === safraId);
    const produto = produtoId ? produtos?.find(p => p.id === produtoId) : null;

    // Get inscricoes with local entrega info
    const { data: allInscricoes, error: inscError } = await supabase
      .from("inscricoes_produtor")
      .select("id, granja, produtores:produtor_id(nome)")
      .eq("ativa", true);

    if (inscError) throw inscError;
    if (!allInscricoes || allInscricoes.length === 0) { toast({ title: "Sem dados" }); return; }

    const inscricaoIds = (allInscricoes as any[]).map(i => i.id);

    // Fetch colheitas with local_entrega
    let colheitasQuery = supabase.from("colheitas")
      .select("inscricao_produtor_id, producao_liquida_kg, local_entrega_terceiro_id, locais_entrega:local_entrega_terceiro_id(nome)")
      .eq("safra_id", safraId);
    if (produtoId) colheitasQuery = colheitasQuery.eq("variedade_id", produtoId);
    const { data: colheitas } = await colheitasQuery;

    const [trDepRes, devRes] = await Promise.all([
      supabase.from("transferencias_deposito").select("inscricao_origem_id, inscricao_destino_id, quantidade_kg, saida:locais_entrega!transferencias_deposito_local_saida_id_fkey(nome), entrada:locais_entrega!transferencias_deposito_local_entrada_id_fkey(nome)").eq("safra_id", safraId),
      supabase.from("devolucoes_deposito").select("inscricao_produtor_id, inscricao_recebe_taxa_id, quantidade_kg, kg_taxa_armazenagem, local:locais_entrega!devolucoes_deposito_local_entrega_id_fkey(nome)").eq("safra_id", safraId).neq("status", "cancelada"),
    ]);

    // Aggregate: key = local + inscricao
    const rowMap: Record<string, ResumoLocalRow> = {};
    const getKey = (local: string, inscId: string) => `${local}::${inscId}`;

    const getRow = (local: string, inscId: string): ResumoLocalRow => {
      const key = getKey(local, inscId);
      if (!rowMap[key]) {
        const insc = (allInscricoes as any[]).find(i => i.id === inscId);
        rowMap[key] = {
          local_entrega: local,
          produtor_nome: insc?.produtores?.nome || "-",
          depositos_kg: 0, devolucoes_kg: 0, tr_saida_kg: 0, tr_entrada_kg: 0, notas_deposito_kg: 0, saldo_kg: 0,
        };
      }
      return rowMap[key];
    };

    // Colheitas grouped by local
    (colheitas || []).forEach((c: any) => {
      const local = c.locais_entrega?.nome || tenantSedeNome;
      getRow(local, c.inscricao_produtor_id).depositos_kg += (c.producao_liquida_kg || 0);
    });

    // Transferências
    (trDepRes.data || []).forEach((t: any) => {
      if (inscricaoIds.includes(t.inscricao_origem_id)) {
        const local = t.saida?.nome || tenantSedeNome;
        getRow(local, t.inscricao_origem_id).tr_saida_kg += (t.quantidade_kg || 0);
      }
      if (inscricaoIds.includes(t.inscricao_destino_id)) {
        const local = t.entrada?.nome || tenantSedeNome;
        getRow(local, t.inscricao_destino_id).tr_entrada_kg += (t.quantidade_kg || 0);
      }
    });

    // Devoluções + Entr.Arm (kg_taxa_armazenagem creditado ao sócio)
    (devRes.data || []).forEach((d: any) => {
      const local = d.local?.nome || tenantSedeNome;
      if (inscricaoIds.includes(d.inscricao_produtor_id)) {
        getRow(local, d.inscricao_produtor_id).devolucoes_kg += (d.quantidade_kg || 0);
      }
      if (d.inscricao_recebe_taxa_id && inscricaoIds.includes(d.inscricao_recebe_taxa_id)) {
        getRow(local, d.inscricao_recebe_taxa_id).notas_deposito_kg += (d.kg_taxa_armazenagem || 0);
      }
    });


    // Calculate saldo
    Object.values(rowMap).forEach(row => {
      row.depositos_kg = Math.round(row.depositos_kg);
      row.devolucoes_kg = Math.round(row.devolucoes_kg);
      row.tr_saida_kg = Math.round(row.tr_saida_kg);
      row.tr_entrada_kg = Math.round(row.tr_entrada_kg);
      row.notas_deposito_kg = Math.round(row.notas_deposito_kg);
      row.saldo_kg = row.depositos_kg - row.devolucoes_kg - row.tr_saida_kg + row.tr_entrada_kg - row.notas_deposito_kg;
    });

    const rows = Object.values(rowMap).sort((a, b) => a.local_entrega.localeCompare(b.local_entrega) || a.produtor_nome.localeCompare(b.produtor_nome));
    if (rows.length === 0) { toast({ title: "Sem dados" }); return; }

    setPendingSheets([{
      name: "Resumo por Local",
      header: ["Local", "Produtor", "Depósitos (kg)", "Devoluções (kg)", "Transf. Saída (kg)", "Transf. Entrada (kg)", "Notas Depósito (kg)", "Saldo (kg)"],
      rows: rows.map(r => [r.local_entrega, r.produtor_nome, r.depositos_kg, r.devolucoes_kg, r.tr_saida_kg, r.tr_entrada_kg, r.notas_deposito_kg, r.saldo_kg]),
    }]);
    gerarResumoProdutoresLocalPdf({
      safraNome: safra?.nome || "-",
      produtoNome: produto?.nome || null,
      pesoSaco: 60,
      sedeNome: tenantSedeNome,
      rows,
    });
  };

  // ========== RESUMO DO PRODUTOR ==========
  const gerarResumoProdutor = async () => {
    if (!produtorId) {
      toast({ title: "Filtro obrigatório", description: "Selecione o produtor.", variant: "destructive" });
      return;
    }
    const produtor = produtoresList?.find(p => p.id === produtorId);
    if (!produtor) { toast({ title: "Produtor não encontrado", variant: "destructive" }); return; }

    // Inscrições do produtor
    const { data: inscricoesProdutor, error: incErr } = await supabase
      .from("inscricoes_produtor")
      .select("id, nome, inscricao_estadual, granja, produtores:produtor_id(nome)")
      .eq("produtor_id", produtorId);
    if (incErr) throw incErr;
    if (!inscricoesProdutor || inscricoesProdutor.length === 0) {
      toast({ title: "Sem dados", description: "Produtor sem inscrições." });
      return;
    }
    const inscIds = inscricoesProdutor.map(i => i.id);
    const inscMap = new Map(inscricoesProdutor.map(i => [i.id, i]));

    // Safras + cultura
    const { data: safrasAll } = await supabase
      .from("safras")
      .select("id, nome, cultura:cultura_id(nome, peso_saco_industria, peso_saco_semente)");
    const safraMap = new Map<string, { nome: string; cultura: string; psInd: number; psSem: number }>();
    (safrasAll || []).forEach((s: any) => {
      safraMap.set(s.id, {
        nome: s.nome,
        cultura: s.cultura?.nome || "-",
        psInd: Number(s.cultura?.peso_saco_industria) || 60,
        psSem: Number(s.cultura?.peso_saco_semente) || 60,
      });
    });

    const safraFilter = (col: string) => safraId ? [col, safraId] as const : null;

    // Colheitas (para depósitos, tipo, local entrega)
    let qCol = supabase.from("colheitas")
      .select("inscricao_produtor_id, safra_id, producao_liquida_kg, tipo_colheita, local_entrega_terceiro_id, locais_entrega:local_entrega_terceiro_id(nome)")
      .in("inscricao_produtor_id", inscIds);
    if (safraId) qCol = qCol.eq("safra_id", safraId);
    const { data: colheitas } = await qCol;

    // Transferências
    let qTrOr = supabase.from("transferencias_deposito")
      .select("inscricao_origem_id, safra_id, quantidade_kg, local_saida_id, local:locais_entrega!transferencias_deposito_local_saida_id_fkey(nome)")
      .in("inscricao_origem_id", inscIds);
    if (safraId) qTrOr = qTrOr.eq("safra_id", safraId);
    let qTrDe = supabase.from("transferencias_deposito")
      .select("inscricao_destino_id, safra_id, quantidade_kg, local_entrada_id, local:locais_entrega!transferencias_deposito_local_entrada_id_fkey(nome)")
      .in("inscricao_destino_id", inscIds);
    if (safraId) qTrDe = qTrDe.eq("safra_id", safraId);
    const [trOrRes, trDeRes] = await Promise.all([qTrOr, qTrDe]);

    // Devoluções
    let qDev = supabase.from("devolucoes_deposito")
      .select("inscricao_produtor_id, safra_id, quantidade_kg, local_entrega_id, local:locais_entrega!devolucoes_deposito_local_entrega_id_fkey(nome)")
      .in("inscricao_produtor_id", inscIds).neq("status", "cancelada");
    if (safraId) qDev = qDev.eq("safra_id", safraId);
    let qDevTx = supabase.from("devolucoes_deposito")
      .select("inscricao_recebe_taxa_id, safra_id, kg_taxa_armazenagem, local_entrega_id, local:locais_entrega!devolucoes_deposito_local_entrega_id_fkey(nome)")
      .in("inscricao_recebe_taxa_id", inscIds).neq("status", "cancelada");
    if (safraId) qDevTx = qDevTx.eq("safra_id", safraId);
    const [devRes, devTxRes] = await Promise.all([qDev, qDevTx]);

    // Compras
    let qCompra = supabase.from("compras_cereais")
      .select("inscricao_comprador_id, safra_id, quantidade_kg, local_entrega_id, local:locais_entrega!compras_cereais_local_entrega_id_fkey(nome)")
      .in("inscricao_comprador_id", inscIds);
    if (safraId) qCompra = qCompra.eq("safra_id", safraId);
    const { data: compras } = await qCompra;

    // Vendas via contratos + remessas
    let qContr = supabase.from("contratos_venda")
      .select("id, inscricao_produtor_id, safra_id")
      .in("inscricao_produtor_id", inscIds);
    if (safraId) qContr = qContr.eq("safra_id", safraId);
    const { data: contratos } = await qContr;
    const contratoInfo = new Map<string, { insc: string; safra: string }>();
    (contratos || []).forEach(c => contratoInfo.set(c.id, { insc: c.inscricao_produtor_id!, safra: c.safra_id! }));
    let remessas: any[] = [];
    if (contratos && contratos.length) {
      const { data: rems } = await supabase.from("remessas_venda")
        .select("contrato_venda_id, kg_remessa")
        .in("contrato_venda_id", contratos.map(c => c.id))
        .neq("status", "cancelada");
      remessas = rems || [];
    }

    // Aggregation: key = safra_id | inscricao_id | local
    type Acc = { safra: string; cultura: string; psInd: number; psSem: number; insc: string; local: string; nome: string; ie: string; tipo: "INDUST" | "SEMENT"; depositos: number; compras: number; vendas: number; devolucao: number; tr_saida: number; tr_entrada: number; ent_armaz: number };
    const rowMap = new Map<string, Acc>();
    const getRow = (safraKey: string, inscKey: string, local: string): Acc | null => {
      const s = safraMap.get(safraKey);
      const insc = inscMap.get(inscKey) as any;
      if (!s || !insc) return null;
      const key = `${safraKey}::${inscKey}::${local}`;
      let r = rowMap.get(key);
      if (!r) {
        r = {
          safra: s.nome, cultura: s.cultura, psInd: s.psInd, psSem: s.psSem,
          // Nome próprio da inscrição (ex.: membro da família com a mesma IE) tem prioridade,
          // replicando o Resumo do Extrato do sistema legado.
          insc: inscKey, local, nome: insc.nome?.trim() || insc.produtores?.nome || produtor.nome, ie: insc.inscricao_estadual || "-",
          tipo: "INDUST",
          depositos: 0, compras: 0, vendas: 0, devolucao: 0, tr_saida: 0, tr_entrada: 0, ent_armaz: 0,
        };
        rowMap.set(key, r);
      }
      return r;
    };

    // Fallback local por (safra, inscricao): usa o local majoritário das colheitas
    const localFallback = new Map<string, string>();
    (colheitas || []).forEach((c: any) => {
      if (!c.safra_id || !c.inscricao_produtor_id) return;
      const key = `${c.safra_id}::${c.inscricao_produtor_id}`;
      if (!localFallback.has(key)) {
        localFallback.set(key, c.locais_entrega?.nome || tenantSedeNome);
      }
    });
    const resolveLocal = (safra: string, insc: string, movLocal: string | null | undefined): string => {
      return movLocal || localFallback.get(`${safra}::${insc}`) || tenantSedeNome;
    };

    (colheitas || []).forEach((c: any) => {
      if (!c.safra_id || !c.inscricao_produtor_id) return;
      const local = c.locais_entrega?.nome || tenantSedeNome;
      const r = getRow(c.safra_id, c.inscricao_produtor_id, local);
      if (!r) return;
      r.depositos += Number(c.producao_liquida_kg) || 0;
      if (c.tipo_colheita === "semente") r.tipo = "SEMENT";
    });

    (trOrRes.data || []).forEach((t: any) => {
      if (!t.safra_id) return;
      const local = resolveLocal(t.safra_id, t.inscricao_origem_id, t.local?.nome);
      const r = getRow(t.safra_id, t.inscricao_origem_id, local);
      if (r) r.tr_saida += Number(t.quantidade_kg) || 0;
    });
    (trDeRes.data || []).forEach((t: any) => {
      if (!t.safra_id) return;
      const local = resolveLocal(t.safra_id, t.inscricao_destino_id, t.local?.nome);
      const r = getRow(t.safra_id, t.inscricao_destino_id, local);
      if (r) r.tr_entrada += Number(t.quantidade_kg) || 0;
    });
    (devRes.data || []).forEach((d: any) => {
      if (!d.safra_id) return;
      const local = resolveLocal(d.safra_id, d.inscricao_produtor_id, d.local?.nome);
      const r = getRow(d.safra_id, d.inscricao_produtor_id, local);
      if (r) r.devolucao += Number(d.quantidade_kg) || 0;
    });
    (devTxRes.data || []).forEach((d: any) => {
      if (!d.safra_id || !d.inscricao_recebe_taxa_id) return;
      const local = resolveLocal(d.safra_id, d.inscricao_recebe_taxa_id, d.local?.nome);
      const r = getRow(d.safra_id, d.inscricao_recebe_taxa_id, local);
      if (r) r.ent_armaz += Number(d.kg_taxa_armazenagem) || 0;
    });
    (compras || []).forEach((c: any) => {
      if (!c.safra_id) return;
      const local = resolveLocal(c.safra_id, c.inscricao_comprador_id, c.local?.nome);
      const r = getRow(c.safra_id, c.inscricao_comprador_id, local);
      if (r) r.compras += Number(c.quantidade_kg) || 0;
    });
    (remessas || []).forEach((rm: any) => {
      const info = contratoInfo.get(rm.contrato_venda_id);
      if (!info) return;
      const local = resolveLocal(info.safra, info.insc, null);
      const r = getRow(info.safra, info.insc, local);
      if (r) r.vendas += Number(rm.kg_remessa) || 0;
    });


    const rows: ResumoProdutorRow[] = Array.from(rowMap.values()).map(r => {
      const dep = Math.round(r.depositos), com = Math.round(r.compras), ven = Math.round(r.vendas),
        dev = Math.round(r.devolucao), trS = Math.round(r.tr_saida), trE = Math.round(r.tr_entrada),
        entA = Math.round(r.ent_armaz);
      const saldo = dep + com - ven - dev - trS + trE - entA;
      return {
        local_entrega: r.local, cultura: r.cultura, safra: r.safra,
        inscricao_estadual: r.ie, nome: r.nome, tipo: r.tipo,
        depositos_kg: dep, compras_kg: com, vendas_kg: ven, devolucao_kg: dev,
        tr_saida_kg: trS, tr_entrada_kg: trE, ent_armaz_kg: entA, saldo_kg: saldo,
        peso_saca: r.tipo === "SEMENT" ? r.psSem : r.psInd,
      };
    });

    if (rows.length === 0) { toast({ title: "Sem dados", description: "Nenhuma movimentação encontrada." }); return; }

    const safraNome = safraId ? (safras?.find(s => s.id === safraId)?.nome || "-") : "Todas";

    setPendingSheets([{
      name: "Resumo do Produtor",
      header: ["Local", "Cultura", "Safra", "Inscrição", "Nome", "Tipo", "Depósitos", "Compras", "Vendas", "Devolução", "Tra.Saída", "Tra.Entrada", "Ent.Armaz.", "Saldo", "Sacos"],
      rows: rows.map(r => [r.local_entrega, r.cultura, r.safra, r.inscricao_estadual, r.nome, r.tipo, r.depositos_kg, r.compras_kg, r.vendas_kg, r.devolucao_kg, r.tr_saida_kg, r.tr_entrada_kg, r.ent_armaz_kg, r.saldo_kg, Math.round(r.saldo_kg / (r.peso_saca || 60))]),
    }]);

    gerarResumoProdutorPdf({
      produtorNome: produtor.nome,
      cpfCnpj: produtor.cpf_cnpj || null,
      safraNome,
      rows,
    });
  };

  // ========== Existing reports ==========
  const gerarExtrato = async () => {
    if (!safraId || !inscricaoId) {
      toast({ title: "Filtros obrigatórios", description: "Selecione a safra e o produtor/inscrição.", variant: "destructive" });
      return;
    }
    const inscricao = inscricoes?.find(i => i.id === inscricaoId);
    const safra = safras?.find(s => s.id === safraId);
    const produto = null;

    const colheitasQuery = supabase
      .from("colheitas")
      .select(colheitasSelect)
      .eq("inscricao_produtor_id", inscricaoId)
      .eq("safra_id", safraId);
    const { data: colheitas, error: colheitasError } = await colheitasQuery.order("data_colheita");
    if (colheitasError) throw colheitasError;

    const trRecQuery = supabase.from("transferencias_deposito").select("data_transferencia, quantidade_kg, inscricao_origem:inscricoes_produtor!transferencias_deposito_inscricao_origem_id_fkey(granja, produtores(nome)), local_entrega:locais_entrega!transferencias_deposito_local_entrada_id_fkey(nome)")
      .eq("inscricao_destino_id", inscricaoId).eq("safra_id", safraId);
    const { data: trRec } = await trRecQuery.order("data_transferencia");

    const trEnvQuery = supabase.from("transferencias_deposito").select("data_transferencia, quantidade_kg, inscricao_destino:inscricoes_produtor!transferencias_deposito_inscricao_destino_id_fkey(granja, produtores(nome)), local_entrega:locais_entrega!transferencias_deposito_local_saida_id_fkey(nome)")
      .eq("inscricao_origem_id", inscricaoId).eq("safra_id", safraId);
    const { data: trEnv } = await trEnvQuery.order("data_transferencia");

    const devQuery = supabase.from("devolucoes_deposito").select("data_devolucao, quantidade_kg, taxa_armazenagem, kg_taxa_armazenagem, local_entrega:locais_entrega!devolucoes_deposito_local_entrega_id_fkey(nome)")
      .eq("inscricao_produtor_id", inscricaoId).eq("safra_id", safraId);
    const { data: devolucoes } = await devQuery.order("data_devolucao");

    const ndQuery = supabase.from("notas_deposito_emitidas").select("data_emissao, quantidade_kg, nota_fiscal:notas_fiscais(numero)")
      .eq("inscricao_produtor_id", inscricaoId).eq("safra_id", safraId);
    const { data: notasDep } = await ndQuery.order("data_emissao");

    // Compras de Cereais — somente quando a inscrição é o COMPRADOR/Sócio.
    // O vendedor não movimenta o saldo do Extrato do Produtor neste relatório.
    const compAdqQuery = supabase.from("compras_cereais")
      .select("codigo, data_compra, quantidade_kg, local_entrega:locais_entrega!compras_cereais_local_entrega_id_fkey(nome), inscricao_vendedor:inscricoes_produtor!compras_cereais_inscricao_vendedor_id_fkey(inscricao_estadual, produtores(nome)), nota_fiscal:notas_fiscais(numero)")
      .eq("inscricao_comprador_id", inscricaoId).eq("safra_id", safraId);
    const { data: compAdq, error: compAdqError } = await compAdqQuery.order("data_compra");
    if (compAdqError) throw compAdqError;

    // Vendas da Produção (mesma abordagem do Extrato de Movimentação):
    // contratos de venda da inscrição -> remessas não canceladas.
    // O Local de Entrega usado é o local padrão (sede) da granja do sócio vendedor.
    let localPadraoVenda = tenantSedeNome;
    const granjaIdInsc = (inscricao as any)?.granja_id || null;
    if (granjaIdInsc) {
      const { data: sedeGranja } = await supabase
        .from("locais_entrega")
        .select("nome")
        .eq("granja_id", granjaIdInsc)
        .eq("is_sede", true)
        .eq("ativo", true)
        .maybeSingle();
      if (sedeGranja?.nome) localPadraoVenda = sedeGranja.nome;
    }

    const { data: contratosVendaExtrato, error: contratosVendaError } = await supabase
      .from("contratos_venda")
      .select("id, comprador:clientes_fornecedores(nome, nome_fantasia)")
      .eq("inscricao_produtor_id", inscricaoId)
      .eq("safra_id", safraId);
    if (contratosVendaError) throw contratosVendaError;

    const compradorPorContrato = new Map<string, string>();
    (contratosVendaExtrato || []).forEach((c: any) => {
      compradorPorContrato.set(c.id, c.comprador?.nome || c.comprador?.nome_fantasia || "-");
    });

    let remessasExtrato: any[] = [];
    if (compradorPorContrato.size > 0) {
      const { data: remData, error: remError } = await supabase
        .from("remessas_venda")
        .select("data_remessa, kg_remessa, contrato_venda_id, variedade:produtos(nome), nota_fiscal:notas_fiscais(numero)")
        .in("contrato_venda_id", Array.from(compradorPorContrato.keys()))
        .neq("status", "cancelada")
        .order("data_remessa");
      if (remError) throw remError;
      remessasExtrato = remData || [];
    }

    const extratoData: ExtratoData = {
      produtorNome: inscricao?.nome?.trim() || inscricao?.produtores?.nome || inscricao?.inscricao_estadual || "-",
      cpfCnpj: null, inscricaoEstadual: inscricao?.inscricao_estadual || null,
      safraNome: safra?.nome || "-", produtoNome: produto?.nome || null,
      colheitas: (colheitas || []).map((c: any) => ({ data_colheita: c.data_colheita, lavoura: c.controle_lavoura?.lavouras?.nome || null, variedade: c.variedade?.nome || null, peso_bruto: c.peso_bruto, peso_tara: c.peso_tara, producao_kg: c.producao_kg, umidade: c.umidade, impureza: c.impureza, kg_desconto_total: c.kg_desconto_total, producao_liquida_kg: c.producao_liquida_kg, local_entrega: c.local_entrega?.nome || null })),
      transferenciasRecebidas: (trRec || []).map((t: any) => ({ data_transferencia: t.data_transferencia, nome_outro: t.inscricao_origem?.produtores?.nome || t.inscricao_origem?.granja || null, quantidade_kg: t.quantidade_kg, local_entrega: t.local_entrega?.nome || null })),
      transferenciasEnviadas: (trEnv || []).map((t: any) => ({ data_transferencia: t.data_transferencia, nome_outro: t.inscricao_destino?.produtores?.nome || t.inscricao_destino?.granja || null, quantidade_kg: t.quantidade_kg, local_entrega: t.local_entrega?.nome || null })),
      devolucoes: (devolucoes || []).map((d: any) => ({ data_devolucao: d.data_devolucao, quantidade_kg: d.quantidade_kg, taxa_armazenagem: d.taxa_armazenagem, kg_taxa_armazenagem: d.kg_taxa_armazenagem, local_entrega: d.local_entrega?.nome || null })),
      notasDeposito: (notasDep || []).map((n: any) => ({ data_emissao: n.data_emissao, nota_fiscal_numero: n.nota_fiscal?.numero?.toString() || null, quantidade_kg: n.quantidade_kg, local_entrega: null })),
      comprasAdquiridas: (compAdq || []).map((c: any) => ({
        data_compra: c.data_compra, quantidade_kg: Number(c.quantidade_kg) || 0,
        contraparte: c.inscricao_vendedor?.produtores?.nome ? `${c.inscricao_vendedor.produtores.nome} - IE:${c.inscricao_vendedor.inscricao_estadual || ""}` : null,
        nfe: c.nota_fiscal?.numero ? String(c.nota_fiscal.numero) : null,
        local_entrega: c.local_entrega?.nome || null,
      })),
      vendas: remessasExtrato.map((r: any) => ({
        data_remessa: r.data_remessa,
        comprador: compradorPorContrato.get(r.contrato_venda_id) || "-",
        variedade: r.variedade?.nome || null,
        quantidade_kg: Number(r.kg_remessa) || 0,
        nfe: r.nota_fiscal?.numero ? String(r.nota_fiscal.numero) : null,
        local_entrega: localPadraoVenda,
      })),
    };

    const PS = 60;
    const sc = (kg: number) => Math.round((kg || 0) / PS);
    const sum = (arr: any[], key: string) => arr.reduce((s, x) => s + (Number(x[key]) || 0), 0);

    const colheitasRows = extratoData.colheitas.map(c => [c.data_colheita ?? "", c.lavoura ?? "", c.variedade ?? "", c.peso_bruto ?? 0, c.peso_tara ?? 0, c.producao_kg ?? 0, c.umidade ?? 0, c.impureza ?? 0, c.kg_desconto_total ?? 0, c.producao_liquida_kg ?? 0, sc(Number(c.producao_liquida_kg) || 0)]);
    if (colheitasRows.length) {
      const totLiq = sum(extratoData.colheitas, "producao_liquida_kg");
      colheitasRows.push(["TOTAL", "", "", sum(extratoData.colheitas, "peso_bruto"), sum(extratoData.colheitas, "peso_tara"), sum(extratoData.colheitas, "producao_kg"), "", "", sum(extratoData.colheitas, "kg_desconto_total"), totLiq, sc(totLiq)]);
    }

    const trRecRows = extratoData.transferenciasRecebidas.map(t => [t.data_transferencia, t.nome_outro ?? "", t.quantidade_kg, sc(Number(t.quantidade_kg) || 0)]);
    if (trRecRows.length) {
      const tot = sum(extratoData.transferenciasRecebidas, "quantidade_kg");
      trRecRows.push(["TOTAL", "", tot, sc(tot)]);
    }

    const trEnvRows = extratoData.transferenciasEnviadas.map(t => [t.data_transferencia, t.nome_outro ?? "", t.quantidade_kg, sc(Number(t.quantidade_kg) || 0)]);
    if (trEnvRows.length) {
      const tot = sum(extratoData.transferenciasEnviadas, "quantidade_kg");
      trEnvRows.push(["TOTAL", "", tot, sc(tot)]);
    }

    const devRows = extratoData.devolucoes.map(d => [d.data_devolucao, d.quantidade_kg, sc(Number(d.quantidade_kg) || 0), d.taxa_armazenagem ?? 0, d.kg_taxa_armazenagem ?? 0]);
    if (devRows.length) {
      const tot = sum(extratoData.devolucoes, "quantidade_kg");
      devRows.push(["TOTAL", tot, sc(tot), "", sum(extratoData.devolucoes, "kg_taxa_armazenagem")]);
    }

    const ndRows = extratoData.notasDeposito.map(n => [n.data_emissao ?? "", n.nota_fiscal_numero ?? "", n.quantidade_kg, sc(Number(n.quantidade_kg) || 0)]);
    if (ndRows.length) {
      const tot = sum(extratoData.notasDeposito, "quantidade_kg");
      ndRows.push(["TOTAL", "", tot, sc(tot)]);
    }

    const comprasAdqRows = (extratoData.comprasAdquiridas || []).map(c => [c.data_compra, c.contraparte ?? "", c.nfe ?? "", c.quantidade_kg, sc(Number(c.quantidade_kg) || 0)]);
    if (comprasAdqRows.length) {
      const tot = sum(extratoData.comprasAdquiridas || [], "quantidade_kg");
      comprasAdqRows.push(["TOTAL", "", "", tot, sc(tot)]);
    }

    const vendasRows = (extratoData.vendas || []).map(v => [v.data_remessa, v.comprador ?? "", v.variedade ?? "", v.nfe ?? "", v.quantidade_kg, sc(Number(v.quantidade_kg) || 0)]);
    if (vendasRows.length) {
      const tot = sum(extratoData.vendas || [], "quantidade_kg");
      vendasRows.push(["TOTAL", "", "", "", tot, sc(tot)]);
    }

    const totalColheitas = sum(extratoData.colheitas, "producao_liquida_kg");
    const totalTrRec = sum(extratoData.transferenciasRecebidas, "quantidade_kg");
    const totalTrEnv = sum(extratoData.transferenciasEnviadas, "quantidade_kg");
    const totalDev = sum(extratoData.devolucoes, "quantidade_kg");
    const totalKgTaxa = sum(extratoData.devolucoes, "kg_taxa_armazenagem");
    const totalCompAdq = sum(extratoData.comprasAdquiridas || [], "quantidade_kg");
    const totalVendas = sum(extratoData.vendas || [], "quantidade_kg");
    const saldo = totalColheitas + totalTrRec + totalCompAdq - totalTrEnv - totalDev - totalKgTaxa - totalVendas;

    const porVariedade = new Map<string, { qtd: number; producao: number; liquida: number }>();
    extratoData.colheitas.forEach((c) => {
      const key = c.variedade || "-";
      const acc = porVariedade.get(key) || { qtd: 0, producao: 0, liquida: 0 };
      acc.qtd += 1;
      acc.producao += Number(c.producao_kg) || 0;
      acc.liquida += Number(c.producao_liquida_kg) || 0;
      porVariedade.set(key, acc);
    });
    const variedadeRows: any[] = Array.from(porVariedade.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([variedade, v]) => [variedade, v.qtd, v.producao, v.liquida, sc(v.liquida)]);
    if (variedadeRows.length) {
      const tQ = variedadeRows.reduce((s, r) => s + (Number(r[1]) || 0), 0);
      const tP = variedadeRows.reduce((s, r) => s + (Number(r[2]) || 0), 0);
      const tL = variedadeRows.reduce((s, r) => s + (Number(r[3]) || 0), 0);
      variedadeRows.push(["TOTAL", tQ, tP, tL, sc(tL)]);
    }

    setPendingSheets([
      { name: "Colheitas", header: ["Data", "Lavoura", "Variedade", "Peso Bruto", "Peso Tara", "Produção (kg)", "Umidade %", "Impureza %", "Desconto (kg)", "Líquido (kg)", "Sacas"], rows: colheitasRows },
      { name: "Transf. Recebidas", header: ["Data", "De", "Qtd (kg)", "Sacas"], rows: trRecRows },
      { name: "Transf. Enviadas", header: ["Data", "Para", "Qtd (kg)", "Sacas"], rows: trEnvRows },
      { name: "Devoluções", header: ["Data", "Qtd (kg)", "Sacas", "Taxa Arm. %", "Kg Taxa"], rows: devRows },
      { name: "Notas Depósito", header: ["Data", "NF", "Qtd (kg)", "Sacas"], rows: ndRows },
      { name: "Compras de Cereais", header: ["Data", "Vendedor", "NFe", "Qtd (kg)", "Sacas"], rows: comprasAdqRows },
      { name: "Vendas da Produção", header: ["Data", "Comprador", "Variedade", "NFe", "Qtd (kg)", "Sacas"], rows: vendasRows },
      { name: "Resumo por Variedade", header: ["Variedade", "Colheitas", "Prod. Bruta (kg)", "Prod. Líquida (kg)", "Sacas"], rows: variedadeRows },
      { name: "Resumo Final", header: ["Descrição", "Kg", "Sacas"], rows: [
        ["Total Colheitas", totalColheitas, sc(totalColheitas)],
        ["(+) Transf. Recebidas", totalTrRec, sc(totalTrRec)],
        ["(+) Compras de Cereais", totalCompAdq, sc(totalCompAdq)],
        ["(-) Transf. Enviadas", totalTrEnv, sc(totalTrEnv)],
        ["(-) Devoluções", totalDev, sc(totalDev)],
        ["(-) Kg Taxa Armazenagem", totalKgTaxa, sc(totalKgTaxa)],
        ["(-) Vendas da Produção", totalVendas, sc(totalVendas)],
        ["SALDO", saldo, sc(saldo)],
      ] },
    ]);

    gerarExtratoProdutorPdf({ ...extratoData, sedeNome: tenantSedeNome });
  };

  const gerarColheitas = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    let query = supabase.from("colheitas").select(colheitasSelect).eq("safra_id", safraId);
    if (produtoId) query = query.eq("variedade_id", produtoId);
    if (siloId) query = query.eq("silo_id", siloId);
    if (dataInicial) query = query.gte("data_colheita", dataInicial);
    if (dataFinal) query = query.lte("data_colheita", dataFinal);
    const { data, error } = await query.order("data_colheita");
    if (error) throw error;
    if (!data || data.length === 0) { toast({ title: "Sem dados", description: "Nenhuma colheita encontrada." }); return; }
    const safra = safras?.find(s => s.id === safraId);
    const prod = produtoId ? produtos?.find(p => p.id === produtoId) : null;
    const filtros = [`Safra: ${safra?.nome || "-"}`, prod ? `Produto: ${prod.nome}` : null].filter(Boolean).join(" | ");
    const mapped: RelColheita[] = data.map((c: any) => ({ data_colheita: c.data_colheita, produtor_nome: c.inscricao_produtor?.produtores?.nome || null, lavoura_nome: c.controle_lavoura?.lavouras?.nome || null, placa: c.placas?.placa || null, peso_bruto: c.peso_bruto, peso_tara: c.peso_tara, producao_kg: c.producao_kg, umidade: c.umidade, impureza: c.impureza, kg_desconto_total: c.kg_desconto_total, producao_liquida_kg: c.producao_liquida_kg, total_sacos: c.total_sacos, ph: c.ph ?? null, ph_corrigido: c.ph_corrigido ?? null }));
    setPendingSheets([{
      name: "Colheitas",
      header: ["Data", "Produtor", "Lavoura", "Placa", "Peso Bruto", "Peso Tara", "Produção (kg)", "Umidade %", "Impureza %", "PH", "PHC", "Desconto (kg)", "Líquido (kg)", "Sacos"],
      rows: mapped.map(m => [m.data_colheita ?? "", m.produtor_nome ?? "", m.lavoura_nome ?? "", m.placa ?? "", m.peso_bruto ?? 0, m.peso_tara ?? 0, m.producao_kg ?? 0, m.umidade ?? 0, m.impureza ?? 0, m.ph ?? "", m.ph_corrigido ?? "", m.kg_desconto_total ?? 0, m.producao_liquida_kg ?? 0, m.total_sacos ?? 0]),
    }]);
    gerarRelatorioColheitasPdf(mapped, filtros);
  };

  // ========== COLHEITA DIÁRIA ==========
  const gerarColheitaDiaria = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }

    const tipoLabels: Record<string, string> = { "1": "Parceria", "2": "Arrendamento", "3": "Terceiros", "todos": "Todos" };

    // Safra + cultura
    const { data: safraRow } = await supabase
      .from("safras")
      .select("id, nome, cultura:cultura_id(nome)")
      .eq("id", safraId)
      .maybeSingle();
    const culturaNome = (safraRow as any)?.cultura?.nome || "-";
    const safraNome = safraRow?.nome || "-";

    // Colheitas do período
    let q = supabase
      .from("colheitas")
      .select(`
        data_colheita, peso_bruto, peso_tara, producao_kg, kg_impureza, impureza, umidade, percentual_desconto,
        kg_umidade, percentual_avariados, kg_avariados, percentual_outros, kg_outros,
        kg_desconto_total, producao_liquida_kg, total_sacos, romaneio, ph, ph_corrigido, tipo_colheita, controle_lavoura_id,

        local_entrega_terceiro_id, inscricao_produtor_id,
        variedade:produtos!colheitas_variedade_id_fkey(nome),
        inscricao_produtor:inscricoes_produtor!colheitas_inscricao_produtor_id_fkey(
          id, inscricao_estadual, tipo, cpf_cnpj, produtores:produtor_id(nome, cpf_cnpj)
        ),
        controle_lavoura:controle_lavouras!colheitas_controle_lavoura_id_fkey(
          area_total, ha_plantado, lavouras(nome)
        ),
        local_entrega:locais_entrega!colheitas_local_entrega_terceiro_id_fkey(nome)
      `)
      .eq("safra_id", safraId)
      .gt("producao_liquida_kg", 0);

    if (dataInicial) q = q.gte("data_colheita", dataInicial);
    if (dataFinal) q = q.lte("data_colheita", dataFinal);
    if (localEntregaId) {
      const localSel = locaisEntrega?.find(l => l.id === localEntregaId);
      if (localSel?.is_sede) {
        // Sede: registros do próprio local OU sem local definido (dados legados)
        q = q.or(`local_entrega_terceiro_id.eq.${localEntregaId},local_entrega_terceiro_id.is.null`);
      } else {
        q = q.eq("local_entrega_terceiro_id", localEntregaId);
      }
    }

    const { data, error } = await q.order("data_colheita");
    if (error) throw error;
    if (!data || data.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma colheita encontrada no período." });
      return;
    }

    // Filtra por tipo de contrato da inscrição do produtor
    const filtradas = tipoProdutorFiltro === "todos"
      ? data
      : data.filter((c: any) => c.inscricao_produtor?.tipo === tipoProdutorFiltro);

    if (filtradas.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma colheita para o tipo de contrato selecionado." });
      return;
    }

    const rows: RelColheitaDiariaRow[] = filtradas.map((c: any) => {
      const nomeProdutor = c.inscricao_produtor?.produtores?.nome || "-";
      const cpfProdutor = c.inscricao_produtor?.produtores?.cpf_cnpj || c.inscricao_produtor?.cpf_cnpj || "-";
      const ha = Number(c.controle_lavoura?.ha_plantado) || Number(c.controle_lavoura?.area_total) || 0;
      return {
        data_colheita: c.data_colheita,
        local_nome: c.local_entrega?.nome || tenantSedeNome,
        lavoura_ie: `${nomeProdutor}/${cpfProdutor}`,
        variedade: c.variedade?.nome || "-",
        peso_bruto: Number(c.producao_kg) || Math.max(0, (Number(c.peso_bruto) || 0) - (Number(c.peso_tara) || 0)),
        perc_impureza: Number(c.impureza) || 0,
        kg_impureza: Number(c.kg_impureza) || 0,
        perc_umidade: Number(c.umidade) || 0,
        perc_desconto: Number(c.percentual_desconto) || 0,
        kg_umidade: Number(c.kg_umidade) || 0,
        perc_avariados: Number(c.percentual_avariados) || 0,
        kg_avariados: Number(c.kg_avariados) || 0,
        perc_outros: Number(c.percentual_outros) || 0,
        kg_outros: Number(c.kg_outros) || 0,
        kg_desconto_total: Number(c.kg_desconto_total) || 0,
        producao_liquida_kg: Number(c.producao_liquida_kg) || 0,
        total_sacos: Number(c.total_sacos) || 0,
        romaneio: c.romaneio != null ? String(c.romaneio) : "",
        ph: Number(c.ph) || 0,
        ph_corrigido: c.ph_corrigido != null ? Number(c.ph_corrigido) : null,
        ha,
        controle_lavoura_id: c.controle_lavoura_id || null,
        tipo_colheita: c.tipo_colheita || "-",
        tipo_produtor_label: tipoLabels[c.inscricao_produtor?.tipo] || "-",
      };

    });

    const periodo = `${dataInicial ? new Date(dataInicial + "T12:00:00").toLocaleDateString("pt-BR") : "-"} a ${dataFinal ? new Date(dataFinal + "T12:00:00").toLocaleDateString("pt-BR") : "-"}`;
    const localFiltroLabel = localEntregaId
      ? (locaisEntrega?.find(l => l.id === localEntregaId)?.nome || "-")
      : "Todos";

    setPendingSheets([{
      name: "Colheita Diária",
      header: ["Data", "Local", "Produtor/CPF", "Variedade", "Kgs.Bruto", "%Imp", "Kgs.Imp", "%Um", "%Desc", "Kgs.Umid", "%Avar", "Avar", "%Outr", "Outros", "Kgs.Desc", "Kgs.Líquido", "SACOS", "Romaneio", "PH", "PHC", "HA", "MÉDIA"],
      rows: rows.map(r => [
        r.data_colheita ?? "", r.local_nome, r.lavoura_ie, r.variedade,
        r.peso_bruto, r.perc_impureza, r.kg_impureza, r.perc_umidade, r.perc_desconto,
        r.kg_umidade, r.perc_avariados, r.kg_avariados, r.perc_outros, r.kg_outros,
        r.kg_desconto_total, r.producao_liquida_kg, r.total_sacos, r.romaneio, r.ph, r.ph_corrigido ?? "", r.ha,
        r.ha > 0 ? Math.round(r.producao_liquida_kg / r.ha) : 0,
      ]),
    }]);

    gerarColheitaDiariaPdf({
      safraNome,
      culturaNome,
      periodo,
      tipoProdutorLabel: tipoLabels[tipoProdutorFiltro] || "Todos",
      localFiltroLabel,
      rows,
    });
  };

  // ========== CUSTOS DA LAVOURA ==========
  const gerarCustosLavoura = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }

    const safraNome = safras?.find(s => s.id === safraId)?.nome || "-";
    const lavouraFiltroLabel = lavouraId
      ? (lavouras?.find(l => l.id === lavouraId)?.nome || "-")
      : "Todas";

    const custos = await fetchCustosLavouraSafra(safraId, lavouraId || null);

    if (custos.length === 0) {
      toast({ title: "Sem dados", description: "Nenhum custo lançado para os filtros selecionados." });
      return;
    }

    const lavourasPdf: RelCustoLavoura[] = custos.map(c => ({
      lavouraNome: c.lavouraNome,
      areaHa: c.areaHa,
      producaoKg: c.producaoKg,
      sacas: c.sacas,
      custoTotal: c.custoTotal,
      custoHa: c.custoHa,
      custoSaca: c.custoSaca,
      linhas: c.linhas.map(l => ({
        label: l.label,
        lancamentos: l.lancamentos,
        total: l.total,
        custoHa: l.custoHa,
        percentual: l.percentual,
      })),
    }));

    setPendingSheets([
      {
        name: "Custos por Tipo",
        header: ["Lavoura", "Tipo", "Lançamentos", "Total (R$)", "R$/ha", "% do Total"],
        rows: lavourasPdf.flatMap(lav => lav.linhas.map(l => [
          lav.lavouraNome, l.label, l.lancamentos,
          Number(l.total.toFixed(2)),
          l.custoHa === null ? null : Number(l.custoHa.toFixed(2)),
          Number(l.percentual.toFixed(1)),
        ])),
      },
      {
        name: "Resumo por Lavoura",
        header: ["Lavoura", "Área (ha)", "Produção (kg)", "Sacas", "Custo Total (R$)", "R$/ha", "R$/saca"],
        rows: lavourasPdf.map(lav => [
          lav.lavouraNome,
          lav.areaHa === null ? null : Number(lav.areaHa.toFixed(2)),
          Math.round(lav.producaoKg),
          Math.round(lav.sacas),
          Number(lav.custoTotal.toFixed(2)),
          lav.custoHa === null ? null : Number(lav.custoHa.toFixed(2)),
          lav.custoSaca === null ? null : Number(lav.custoSaca.toFixed(2)),
        ]),
      },
    ]);

    gerarCustosLavouraPdf({ safraNome, lavouraFiltroLabel, lavouras: lavourasPdf });
  };

  // ========== ENTREGA POR VARIEDADE ==========
  const gerarEntregaVariedade = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }

    const tipoLabels: Record<string, string> = { "1": "Parceria", "2": "Arrendamento", "3": "Terceiros", "todos": "Todos" };

    const { data: safraRow } = await supabase
      .from("safras")
      .select("id, nome, cultura:cultura_id(nome)")
      .eq("id", safraId)
      .maybeSingle();
    const culturaNome = (safraRow as any)?.cultura?.nome || "-";
    const safraNome = safraRow?.nome || "-";

    let q = supabase
      .from("colheitas")
      .select(`
        producao_liquida_kg, tipo_colheita, local_entrega_terceiro_id,
        variedade:produtos!colheitas_variedade_id_fkey(nome),
        inscricao_produtor:inscricoes_produtor!colheitas_inscricao_produtor_id_fkey(
          id, inscricao_estadual, tipo, cpf_cnpj, produtores:produtor_id(nome, cpf_cnpj)
        ),
        local_entrega:locais_entrega!colheitas_local_entrega_terceiro_id_fkey(nome)
      `)
      .eq("safra_id", safraId)
      .gt("producao_liquida_kg", 0);

    if (localEntregaId) {
      const localSel = locaisEntrega?.find(l => l.id === localEntregaId);
      if (localSel?.is_sede) {
        // Sede: registros do próprio local OU sem local definido (dados legados)
        q = q.or(`local_entrega_terceiro_id.eq.${localEntregaId},local_entrega_terceiro_id.is.null`);
      } else {
        q = q.eq("local_entrega_terceiro_id", localEntregaId);
      }
    }

    const { data, error } = await q;
    if (error) throw error;

    const filtradas = (data || []).filter((c: any) =>
      tipoProdutorFiltro === "todos" ? true : c.inscricao_produtor?.tipo === tipoProdutorFiltro
    );

    if (filtradas.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma colheita encontrada para os filtros selecionados." });
      return;
    }

    // Agrega por Local -> Tipo Entrega -> Inscrição -> Tipo colheita -> Variedade
    const mapa = new Map<string, RelEntregaVariedadeRow>();
    filtradas.forEach((c: any) => {
      const localNome = c.local_entrega?.nome || tenantSedeNome;
      const tipoEntrega = tipoLabels[c.inscricao_produtor?.tipo] || "Não informado";
      const produtorNome = (c.inscricao_produtor?.produtores?.nome || "-").toUpperCase();
      const ie = c.inscricao_produtor?.inscricao_estadual || "-";
      const cpf = c.inscricao_produtor?.produtores?.cpf_cnpj || c.inscricao_produtor?.cpf_cnpj || "-";
      const tipoColheita = String(c.tipo_colheita || "-").toUpperCase();
      const variedade = c.variedade?.nome || "-";
      const key = [localNome, tipoEntrega, ie, produtorNome, tipoColheita, variedade].join("|");
      const atual = mapa.get(key);
      const kg = Number(c.producao_liquida_kg) || 0;
      if (atual) {
        atual.kg += kg;
      } else {
        mapa.set(key, {
          local_nome: localNome,
          tipo_entrega_label: tipoEntrega,
          produtor_nome: produtorNome,
          inscricao_estadual: ie,
          cpf,
          tipo_colheita: tipoColheita,
          variedade,
          kg,
          sacos: 0,
        });
      }
    });

    const rows: RelEntregaVariedadeRow[] = Array.from(mapa.values()).map(r => ({
      ...r,
      kg: Math.round(r.kg),
      sacos: Math.round(r.kg / 60),
    }));

    const localFiltroLabel = localEntregaId
      ? (locaisEntrega?.find(l => l.id === localEntregaId)?.nome || "-")
      : "Todos";

    setPendingSheets([{
      name: "Entrega por Variedade",
      header: ["Local", "Tipo Entrega", "Inscrição", "Nome", "CPF", "Tipo", "Variedade", "Depósitos", "Sacos"],
      rows: rows.map(r => [
        r.local_nome, r.tipo_entrega_label, r.inscricao_estadual, r.produtor_nome,
        r.cpf, r.tipo_colheita, r.variedade, r.kg, r.sacos,
      ]),
    }]);

    gerarEntregaVariedadePdf({
      safraNome,
      culturaNome,
      tipoProdutorLabel: tipoLabels[tipoProdutorFiltro] || "Todos",
      localFiltroLabel,
      rows,
    });
  };

  // ========== EXTRATO DE DEPÓSITOS POR PRODUTOR ==========
  const gerarExtratoDepositos = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    if (!produtorId) { toast({ title: "Filtro obrigatório", description: "Selecione o produtor.", variant: "destructive" }); return; }

    const { data: safraRow } = await supabase
      .from("safras")
      .select("id, nome, cultura:cultura_id(nome)")
      .eq("id", safraId)
      .maybeSingle();
    const culturaNome = (safraRow as any)?.cultura?.nome || "-";
    const safraNome = safraRow?.nome || "-";

    const produtorSel = produtoresList?.find(p => p.id === produtorId);
    const produtorNome = produtorSel?.nome || "-";

    // IEs do produtor selecionado
    const inscricoesDoProdutor = (inscricoes || []).filter(i => i.produtores?.id === produtorId || i.produtor_id === produtorId);
    let inscricaoIdsFiltro = inscricoesDoProdutor.map(i => i.id);
    if (inscricaoId) inscricaoIdsFiltro = inscricaoIdsFiltro.filter(id => id === inscricaoId);
    if (inscricaoIdsFiltro.length === 0) {
      toast({ title: "Sem dados", description: "Produtor sem inscrições cadastradas." });
      return;
    }

    let q = supabase
      .from("colheitas")
      .select(`
        data_colheita, peso_bruto, peso_tara, producao_kg, kg_impureza, impureza, umidade, percentual_desconto,
        kg_umidade, percentual_avariados, kg_avariados, percentual_outros, kg_outros,
        kg_desconto_total, producao_liquida_kg, total_sacos, romaneio, ph, ph_corrigido, tipo_colheita,
        local_entrega_terceiro_id, inscricao_produtor_id,
        variedade:produtos!colheitas_variedade_id_fkey(nome),
        inscricao_produtor:inscricoes_produtor!colheitas_inscricao_produtor_id_fkey(
          id, inscricao_estadual, nome_fantasia, produtores:produtor_id(nome)
        ),
        local_entrega:locais_entrega!colheitas_local_entrega_terceiro_id_fkey(nome)
      `)
      .eq("safra_id", safraId)
      .in("inscricao_produtor_id", inscricaoIdsFiltro)
      .gt("producao_liquida_kg", 0);

    if (dataInicial) q = q.gte("data_colheita", dataInicial);
    if (dataFinal) q = q.lte("data_colheita", dataFinal);

    const { data, error } = await q.order("data_colheita");
    if (error) throw error;
    if (!data || data.length === 0) {
      toast({ title: "Sem dados", description: "Nenhum depósito encontrado para os filtros." });
      return;
    }

    const rows: RelExtratoDepRow[] = (data as any[]).map((c: any) => {
      const bruto = Number(c.peso_bruto) || 0;
      const tara = Number(c.peso_tara) || 0;
      const liquido = Number(c.producao_kg) || Math.max(0, bruto - tara);
      const inscNome = c.inscricao_produtor?.produtores?.nome || "-";
      const inscFant = c.inscricao_produtor?.nome_fantasia || "";
      return {
        local_nome: c.local_entrega?.nome || tenantSedeNome,
        inscricao_id: c.inscricao_produtor?.id || c.inscricao_produtor_id,
        inscricao_estadual: c.inscricao_produtor?.inscricao_estadual || "-",
        inscricao_nome: inscFant ? `${inscNome} - ${inscFant}` : inscNome,
        data_colheita: c.data_colheita,
        romaneio: c.romaneio != null ? String(c.romaneio) : "",
        tipo_colheita: c.tipo_colheita || "",
        peso_bruto: bruto,
        peso_tara: tara,
        peso_liquido: liquido,
        perc_impureza: Number(c.impureza) || 0,
        kg_impureza: Number(c.kg_impureza) || 0,
        perc_umidade: Number(c.umidade) || 0,
        perc_desconto: Number(c.percentual_desconto) || 0,
        kg_umidade: Number(c.kg_umidade) || 0,
        perc_avariados: Number(c.percentual_avariados) || 0,
        kg_avariados: Number(c.kg_avariados) || 0,
        perc_outros: Number(c.percentual_outros) || 0,
        kg_outros: Number(c.kg_outros) || 0,
        kg_desconto_total: Number(c.kg_desconto_total) || 0,
        producao_liquida_kg: Number(c.producao_liquida_kg) || 0,
        total_sacos: Number(c.total_sacos) || 0,
        ph: Number(c.ph) || 0,
        ph_corrigido: c.ph_corrigido != null && Number(c.ph_corrigido) > 0 ? Number(c.ph_corrigido) : null,
        variedade: c.variedade?.nome || "-",
      };
    });

    const inscSel = inscricaoId ? inscricoesDoProdutor.find(i => i.id === inscricaoId) : null;
    const filtroInscLabel = inscSel ? `${inscSel.inscricao_estadual}${inscSel.nome_fantasia ? ' - ' + inscSel.nome_fantasia : ''}` : null;

    gerarExtratoDepositosProdutorPdf({
      produtorNome,
      safraNome,
      culturaNome,
      filtroInscricao: filtroInscLabel,
      orientation: vendasOrientacao,
      format: vendasTamanho,
      rows,
    });
  };

  // ========== EXTRATO DE MOVIMENTAÇÃO (livro-razão) ==========
  const gerarExtratoMovimentacao = async (titulo?: string) => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    if (!produtorId) { toast({ title: "Filtro obrigatório", description: "Selecione o produtor.", variant: "destructive" }); return; }

    const { data: safraRow } = await supabase.from("safras").select("id, nome").eq("id", safraId).maybeSingle();
    const safraNome = safraRow?.nome || "-";

    const produtorSel = produtoresList?.find(p => p.id === produtorId);
    const produtorNome = produtorSel?.nome || "-";
    const produtorCpf = (produtorSel as any)?.cpf_cnpj || null;

    // Local de entrega padrão da granja do produtor (sócio vendedor).
    // Usado nas VENDAS, que gravam o local do comprador em `local_entrega_nome`.
    let localPadraoGranja = tenantSedeNome;
    const granjaIdProdutor = (produtorSel as any)?.granja_id || (produtorSel as any)?.granja?.id || null;
    if (granjaIdProdutor) {
      const { data: sedeGranja } = await supabase
        .from("locais_entrega")
        .select("nome")
        .eq("granja_id", granjaIdProdutor)
        .eq("is_sede", true)
        .eq("ativo", true)
        .maybeSingle();
      if (sedeGranja?.nome) localPadraoGranja = sedeGranja.nome;
    }

    const inscricoesDoProdutor = (inscricoes || []).filter(i => i.produtores?.id === produtorId || i.produtor_id === produtorId);
    let inscricaoIdsFiltro = inscricoesDoProdutor.map(i => i.id);
    if (inscricaoId) inscricaoIdsFiltro = inscricaoIdsFiltro.filter(id => id === inscricaoId);
    if (inscricaoIdsFiltro.length === 0) {
      toast({ title: "Sem dados", description: "Produtor sem inscrições cadastradas." });
      return;
    }

    // Índice para dados da IE
    const inscIdx = new Map<string, { ie: string; nome: string }>();
    inscricoesDoProdutor.forEach(i => {
      // Nome próprio da inscrição (ex.: cônjuge com a mesma IE) tem prioridade.
      const nm = (i.nome && i.nome.trim()) || i.produtores?.nome || "-";
      const fant = (i as any).nome_fantasia || "";
      inscIdx.set(i.id, { ie: i.inscricao_estadual || "-", nome: fant ? `${nm} - ${fant}` : nm });
    });

    const dataGteCol = dataInicial ? { col: dataInicial } : null;
    const dataLteCol = dataFinal ? { col: dataFinal } : null;

    // Colheitas -> Depósito
    let qCol = supabase.from("colheitas").select(`
      data_colheita, producao_liquida_kg, total_sacos, romaneio, tipo_colheita,
      inscricao_produtor_id,
      variedade:produtos!colheitas_variedade_id_fkey(nome),
      local_entrega:locais_entrega!colheitas_local_entrega_terceiro_id_fkey(nome)
    `).eq("safra_id", safraId).in("inscricao_produtor_id", inscricaoIdsFiltro).gt("producao_liquida_kg", 0);
    if (dataGteCol) qCol = qCol.gte("data_colheita", dataGteCol.col);
    if (dataLteCol) qCol = qCol.lte("data_colheita", dataLteCol.col);
    const { data: cols } = await qCol;

    // Compras de Cereais: somente quando o produtor/IE é o COMPRADOR (Sócio).
    // O vendedor não movimenta o saldo deste extrato.
    let qComC = supabase.from("compras_cereais").select(`
      data_compra, quantidade_kg, codigo,
      inscricao_vendedor_id, inscricao_comprador_id,
      produto:produtos(nome),
      local_entrega:locais_entrega!compras_cereais_local_entrega_id_fkey(nome),
      inscricao_comprador:inscricoes_produtor!compras_cereais_inscricao_comprador_id_fkey(inscricao_estadual, produtores(nome)),
      inscricao_vendedor:inscricoes_produtor!compras_cereais_inscricao_vendedor_id_fkey(inscricao_estadual, produtores(nome)),
      nota_fiscal:notas_fiscais(numero)
    `).eq("safra_id", safraId).in("inscricao_comprador_id", inscricaoIdsFiltro);
    if (dataInicial) qComC = qComC.gte("data_compra", dataInicial);
    if (dataFinal) qComC = qComC.lte("data_compra", dataFinal);
    const { data: comprasComprador, error: comprasCompradorError } = await qComC;
    if (comprasCompradorError) throw comprasCompradorError;

    // Transferências (origem = saída / destino = entrada)
    let qTrOr = supabase.from("transferencias_deposito").select(`
      data_transferencia, quantidade_kg, codigo,
      inscricao_origem_id, inscricao_destino_id,
      produto:produtos(nome),
      local_saida:locais_entrega!transferencias_deposito_local_saida_id_fkey(nome),
      inscricao_destino:inscricoes_produtor!transferencias_deposito_inscricao_destino_id_fkey(inscricao_estadual, produtores(nome))
    `).eq("safra_id", safraId).in("inscricao_origem_id", inscricaoIdsFiltro);
    if (dataInicial) qTrOr = qTrOr.gte("data_transferencia", dataInicial);
    if (dataFinal) qTrOr = qTrOr.lte("data_transferencia", dataFinal);
    const { data: transfOrigem } = await qTrOr;

    let qTrDe = supabase.from("transferencias_deposito").select(`
      data_transferencia, quantidade_kg, codigo,
      inscricao_origem_id, inscricao_destino_id,
      produto:produtos(nome),
      local_entrada:locais_entrega!transferencias_deposito_local_entrada_id_fkey(nome),
      inscricao_origem:inscricoes_produtor!transferencias_deposito_inscricao_origem_id_fkey(inscricao_estadual, produtores(nome))
    `).eq("safra_id", safraId).in("inscricao_destino_id", inscricaoIdsFiltro);
    if (dataInicial) qTrDe = qTrDe.gte("data_transferencia", dataInicial);
    if (dataFinal) qTrDe = qTrDe.lte("data_transferencia", dataFinal);
    const { data: transfDestino } = await qTrDe;

    // Devoluções
    let qDev = supabase.from("devolucoes_deposito").select(`
      data_devolucao, quantidade_kg, codigo,
      inscricao_produtor_id,
      produto:produtos(nome),
      local_entrega:locais_entrega(nome),
      nota_fiscal:notas_fiscais(numero)
    `).eq("safra_id", safraId).in("inscricao_produtor_id", inscricaoIdsFiltro).neq("status", "cancelada");
    if (dataInicial) qDev = qDev.gte("data_devolucao", dataInicial);
    if (dataFinal) qDev = qDev.lte("data_devolucao", dataFinal);
    const { data: devs } = await qDev;

    // Remessas (Venda) -> via contratos_venda do produtor
    const { data: contratos } = await supabase.from("contratos_venda")
      .select("id, comprador:clientes_fornecedores(nome), inscricao_produtor_id")
      .eq("safra_id", safraId)
      .in("inscricao_produtor_id", inscricaoIdsFiltro);
    const contratoIds = (contratos || []).map(c => c.id);
    const contratoIdx = new Map<string, { comprador: string; inscricao_id: string }>();
    (contratos || []).forEach((c: any) => {
      contratoIdx.set(c.id, { comprador: c.comprador?.nome || "-", inscricao_id: c.inscricao_produtor_id });
    });

    let remessas: any[] = [];
    if (contratoIds.length > 0) {
      let qRem = supabase.from("remessas_venda").select(`
        data_remessa, kg_remessa, sacos, romaneio, contrato_venda_id,
        local_entrega_nome,
        variedade:produtos(nome),
        nota_fiscal:notas_fiscais(numero)
      `).in("contrato_venda_id", contratoIds).neq("status", "cancelada");
      if (dataInicial) qRem = qRem.gte("data_remessa", dataInicial);
      if (dataFinal) qRem = qRem.lte("data_remessa", dataFinal);
      const { data } = await qRem;
      remessas = data || [];
    }

    // Consolida
    const rows: ExtratoMovRow[] = [];

    (cols || []).forEach((c: any) => {
      const insc = inscIdx.get(c.inscricao_produtor_id) || { ie: "-", nome: produtorNome };
      const kg = Number(c.producao_liquida_kg) || 0;
      const sacos = Number(c.total_sacos) || 0;
      rows.push({
        local_nome: c.local_entrega?.nome || tenantSedeNome,
        inscricao_id: c.inscricao_produtor_id, inscricao_estadual: insc.ie, inscricao_nome: insc.nome,
        data: c.data_colheita, operacao: "deposito",
        docto: c.romaneio != null ? String(c.romaneio) : "",
        tipo: c.tipo_colheita || "",
        variedade: c.variedade?.nome || "",
        kilos: kg, sacos, nfe: "", contraparte: "",
      });
    });

    (comprasComprador || []).forEach((r: any) => {
      // Produtor é comprador => entrada no seu extrato (compra recebida)
      const insc = inscIdx.get(r.inscricao_comprador_id) || { ie: "-", nome: produtorNome };
      const kg = Number(r.quantidade_kg) || 0;
      const vend = r.inscricao_vendedor?.produtores?.nome
        ? `${r.inscricao_vendedor.produtores.nome} - IE:${r.inscricao_vendedor.inscricao_estadual || ""}`
        : "-";
      rows.push({
        local_nome: r.local_entrega?.nome || tenantSedeNome,
        inscricao_id: r.inscricao_comprador_id, inscricao_estadual: insc.ie, inscricao_nome: insc.nome,
        data: r.data_compra, operacao: "compra",
        docto: r.codigo != null ? String(r.codigo) : "",
        tipo: "", variedade: r.produto?.nome || "",
        kilos: kg, sacos: Math.round(kg / 60),
        nfe: r.nota_fiscal?.numero ? String(r.nota_fiscal.numero) : "",
        contraparte: vend,
      });
    });

    (transfOrigem || []).forEach((t: any) => {
      const insc = inscIdx.get(t.inscricao_origem_id) || { ie: "-", nome: produtorNome };
      const kg = Number(t.quantidade_kg) || 0;
      const dest = t.inscricao_destino?.produtores?.nome
        ? `${t.inscricao_destino.produtores.nome} - IE:${t.inscricao_destino.inscricao_estadual || ""}`
        : "-";
      rows.push({
        local_nome: t.local_saida?.nome || tenantSedeNome,
        inscricao_id: t.inscricao_origem_id, inscricao_estadual: insc.ie, inscricao_nome: insc.nome,
        data: t.data_transferencia, operacao: "transf_saida",
        docto: t.codigo != null ? String(t.codigo) : "",
        tipo: "", variedade: t.produto?.nome || "",
        kilos: -kg, sacos: -Math.round(kg / 60),
        nfe: "", contraparte: dest,
      });
    });

    (transfDestino || []).forEach((t: any) => {
      const insc = inscIdx.get(t.inscricao_destino_id) || { ie: "-", nome: produtorNome };
      const kg = Number(t.quantidade_kg) || 0;
      const org = t.inscricao_origem?.produtores?.nome
        ? `${t.inscricao_origem.produtores.nome} - IE:${t.inscricao_origem.inscricao_estadual || ""}`
        : "-";
      rows.push({
        local_nome: t.local_entrada?.nome || tenantSedeNome,
        inscricao_id: t.inscricao_destino_id, inscricao_estadual: insc.ie, inscricao_nome: insc.nome,
        data: t.data_transferencia, operacao: "transf_entrada",
        docto: t.codigo != null ? String(t.codigo) : "",
        tipo: "", variedade: t.produto?.nome || "",
        kilos: kg, sacos: Math.round(kg / 60),
        nfe: "", contraparte: org,
      });
    });

    (devs || []).forEach((d: any) => {
      const insc = inscIdx.get(d.inscricao_produtor_id) || { ie: "-", nome: produtorNome };
      const kg = Number(d.quantidade_kg) || 0;
      rows.push({
        local_nome: d.local_entrega?.nome || tenantSedeNome,
        inscricao_id: d.inscricao_produtor_id, inscricao_estadual: insc.ie, inscricao_nome: insc.nome,
        data: d.data_devolucao, operacao: "devolucao",
        docto: d.codigo != null ? String(d.codigo) : "",
        tipo: "", variedade: d.produto?.nome || "",
        kilos: -kg, sacos: -Math.round(kg / 60),
        nfe: d.nota_fiscal?.numero ? String(d.nota_fiscal.numero) : "",
        contraparte: "",
      });
    });

    (remessas || []).forEach((r: any) => {
      const meta = contratoIdx.get(r.contrato_venda_id);
      const inscId = meta?.inscricao_id || "";
      const insc = inscIdx.get(inscId) || { ie: "-", nome: produtorNome };
      const kg = Number(r.kg_remessa) || 0;
      rows.push({
        // Venda usa sempre o local de entrega padrão da granja do sócio vendedor,
        // e não o local do comprador gravado na remessa.
        local_nome: localPadraoGranja,
        inscricao_id: inscId, inscricao_estadual: insc.ie, inscricao_nome: insc.nome,
        data: r.data_remessa, operacao: "venda",
        docto: r.romaneio != null ? String(r.romaneio) : "",
        tipo: "", variedade: r.variedade?.nome || "",
        kilos: -kg, sacos: -(Number(r.sacos) || Math.round(kg / 60)),
        nfe: r.nota_fiscal?.numero ? String(r.nota_fiscal.numero) : "",
        contraparte: meta?.comprador || "-",
      });
    });

    if (rows.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma movimentação encontrada para os filtros." });
      return;
    }

    // Filtro opcional por tipo de operação (aplicado após calcular o local canônico da IE)
    const opSel = OPERACOES_EXTRATO.find(o => o.value === operacaoFiltro);

    // Normaliza o Local por IE: cada Inscrição aparece sob um único "Local de Entrega"
    // (o local dos depósitos/colheitas; fallback = transferências/compras; senão sede).
    // Isso evita que Vendas e Compras criem sub-grupos separados por local dentro da mesma IE.
    const localPorInsc = new Map<string, string>();
    const prioridade: Record<string, number> = { deposito: 1, transf_entrada: 2, transf_saida: 3, compra: 4, devolucao: 5, venda: 6 };
    const melhorLocal = new Map<string, { local: string; peso: number }>();
    rows.forEach(r => {
      if (!r.inscricao_id) return;
      const peso = prioridade[r.operacao] ?? 99;
      const atual = melhorLocal.get(r.inscricao_id);
      if (!atual || peso < atual.peso) melhorLocal.set(r.inscricao_id, { local: r.local_nome || tenantSedeNome, peso });
    });
    melhorLocal.forEach((v, k) => localPorInsc.set(k, v.local));
    rows.forEach(r => {
      const canon = localPorInsc.get(r.inscricao_id);
      if (canon) r.local_nome = canon;
    });


    const rowsFinais = opSel ? rows.filter(r => opSel.ops.includes(r.operacao)) : rows;
    if (rowsFinais.length === 0) {
      toast({ title: "Sem dados", description: `Nenhuma movimentação do tipo "${opSel?.label}" para os filtros.` });
      return;
    }

    const inscSel = inscricaoId ? inscricoesDoProdutor.find(i => i.id === inscricaoId) : null;
    const filtroInscLabel = inscSel ? `${inscSel.inscricao_estadual}${(inscSel as any).nome_fantasia ? ' - ' + (inscSel as any).nome_fantasia : ''}` : null;

    gerarExtratoMovimentacaoPdf({
      produtorNome, cpfCnpj: produtorCpf, safraNome,
      filtroInscricao: filtroInscLabel,
      filtroOperacao: opSel?.label || null,
      titulo,
      orientation: vendasOrientacao, format: vendasTamanho,
      rows: rowsFinais,
    });
  };


  const gerarResumoColheitaLavoura = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }

    const tipoLabels: Record<string, string> = { "1": "Particular", "2": "Arrendamento", "3": "Terceiros", "todos": "Todos" };

    const { data: safraRow } = await supabase
      .from("safras")
      .select("id, nome, cultura:cultura_id(nome)")
      .eq("id", safraId)
      .maybeSingle();
    const culturaNomeSafra = (safraRow as any)?.cultura?.nome || "-";
    const safraNome = safraRow?.nome || "-";

    const { data, error } = await supabase
      .from("colheitas")
      .select(`
        peso_bruto, peso_tara, producao_kg, kg_impureza, impureza, umidade, percentual_desconto,
        kg_umidade, percentual_avariados, kg_avariados, percentual_outros, kg_outros,
        kg_desconto_total, producao_liquida_kg, total_sacos, controle_lavoura_id,
        local_entrega_terceiro_id,
        inscricao_produtor:inscricoes_produtor!colheitas_inscricao_produtor_id_fkey(
          id, tipo
        ),
        controle_lavoura:controle_lavouras!colheitas_controle_lavoura_id_fkey(
          area_total, ha_plantado,
          lavouras(nome)
        ),
        local_entrega:locais_entrega!colheitas_local_entrega_terceiro_id_fkey(nome)
      `)
      .eq("safra_id", safraId)
      .gt("producao_liquida_kg", 0);

    if (error) throw error;
    if (!data || data.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma colheita encontrada na safra." });
      return;
    }

    const filtradas = tipoProdutorFiltro === "todos"
      ? data
      : data.filter((c: any) => c.inscricao_produtor?.tipo === tipoProdutorFiltro);

    if (filtradas.length === 0) {
      toast({ title: "Sem dados", description: "Nenhuma colheita para o tipo de contrato selecionado." });
      return;
    }

    const rows: RelResumoColheitaRow[] = filtradas.map((c: any) => {
      const lav = c.controle_lavoura?.lavouras?.nome || "-";
      const ha = Number(c.controle_lavoura?.ha_plantado) || Number(c.controle_lavoura?.area_total) || 0;
      const culturaLav = culturaNomeSafra;
      return {
        cultura_nome: culturaLav,
        local_nome: c.local_entrega?.nome || tenantSedeNome,
        lavoura_nome: lav,
        controle_lavoura_id: c.controle_lavoura_id || null,
        ha,
        peso_bruto: Number(c.producao_kg) || Math.max(0, (Number(c.peso_bruto) || 0) - (Number(c.peso_tara) || 0)),
        perc_impureza: Number(c.impureza) || 0,
        kg_impureza: Number(c.kg_impureza) || 0,
        perc_umidade: Number(c.umidade) || 0,
        perc_desconto: Number(c.percentual_desconto) || 0,
        kg_umidade: Number(c.kg_umidade) || 0,
        perc_avariados: Number(c.percentual_avariados) || 0,
        kg_avariados: Number(c.kg_avariados) || 0,
        perc_outros: Number(c.percentual_outros) || 0,
        kg_outros: Number(c.kg_outros) || 0,
        kg_desconto_total: Number(c.kg_desconto_total) || 0,
        producao_liquida_kg: Number(c.producao_liquida_kg) || 0,
        total_sacos: Number(c.total_sacos) || 0,
      };
    });

    setPendingSheets([{
      name: "Resumo Colheita Lavoura",
      header: ["Cultura", "Local", "Lavoura", "Qtd Cargas", "Kgs.Bruto", "Kgs.Imp", "Kgs.Umid", "Kgs.Avar", "Kgs.Outr", "Kgs.Desc", "Kgs.Líquido", "SACOS", "HA"],
      rows: rows.map(r => [
        r.cultura_nome, r.local_nome, r.lavoura_nome, 1,
        r.peso_bruto, r.kg_impureza, r.kg_umidade, r.kg_avariados, r.kg_outros,
        r.kg_desconto_total, r.producao_liquida_kg, r.total_sacos, r.ha,
      ]),
    }]);

    gerarResumoColheitaLavouraPdf({
      safraNome,
      culturaNome: culturaNomeSafra,
      tipoProdutorLabel: tipoLabels[tipoProdutorFiltro] || "Todos",
      rows,
    });
  };




  // Use the explicitly chosen invoice season. Legacy unassigned invoices
  // retain their own section and are never attributed by the emission date.
  const obterVendasDiretas = (): Promise<VendaDiretaRow[]> => {
    const filtros = { safraId, dataInicial, dataFinal, compradorId,
      compradorDocumento: clientes?.find(c => c.id === compradorId)?.cpf_cnpj,
      inscricaoId: tipo === "extrato_venda_producao" ? inscricaoId : "" };
    return queryClient.fetchQuery({ queryKey: ["vendas-diretas-relatorio", filtros],
      queryFn: () => carregarVendasDiretas(filtros), staleTime: 0 });
  };
  const periodoVendasDiretas = () => `${dataInicial ? fmtD(dataInicial) : "Sem limite inicial"} a ${dataFinal ? fmtD(dataFinal) : "Sem limite final"}`;
  const planilhaVendasDiretas = (rows: VendaDiretaRow[]): RelatorioSheet => ({
    name: "Vendas sem contrato",
    header: ["Vínculo da safra", "NF-e/Série", "Data", "Vendedor / IE", "Comprador", "Produto", "Quantidade", "Unidade", "Peso (kg)", "Valor produtos (R$)"],
    rows: rows.map(r => [r.safra_id ? "Safra selecionada" : "Safra não informada", r.numero, r.data, r.vendedor, r.comprador, r.produto, r.quantidade, r.unidade, r.kg, r.valor]),
  });

  const gerarVendas = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    let query = supabase.from("contratos_venda").select(`id, numero, data_contrato, quantidade_kg, preco_kg, valor_total, comprador_id, comprador:clientes_fornecedores(nome, nome_fantasia, cpf_cnpj), produto:produtos(nome)`).eq("safra_id", safraId);
    if (compradorId) query = query.eq("comprador_id", compradorId);
    if (dataInicial) query = query.gte("data_contrato", dataInicial);
    if (dataFinal) query = query.lte("data_contrato", dataFinal);
    const contratos = await lerTodasPaginas(offset => query.order("numero").order("id").range(offset, offset + 499));
    if (!contratos?.length) { toast({ title: "Sem dados", description: "Nenhum contrato de venda encontrado para os filtros." }); return; }
    const mapped: RelContratoVenda[] = await Promise.all((contratos || []).map(async (c: any) => {
      const remessas = await lerTodasPaginas(offset => supabase.from("remessas_venda").select("id, kg_remessa").eq("contrato_venda_id", c.id || "").neq("status", "cancelada").order("id").range(offset, offset + 499));
      const total_carregado_kg = remessas?.reduce((s, r) => s + (Number(r.kg_remessa) || 0), 0) || 0;
      return { numero: c.numero, data_contrato: c.data_contrato, comprador_id: c.comprador_id ?? null, comprador_nome: c.comprador?.nome_fantasia ? `${c.comprador.nome} (${c.comprador.nome_fantasia})` : c.comprador?.nome || null, comprador_cpf_cnpj: c.comprador?.cpf_cnpj || null, produto_nome: c.produto?.nome || null, quantidade_kg: c.quantidade_kg, preco_kg: c.preco_kg, valor_total: c.valor_total, total_carregado_kg, saldo_kg: (c.quantidade_kg || 0) - total_carregado_kg };
    }));

    const safra = safras?.find(s => s.id === safraId);
    setPendingSheets([{
      name: "Vendas",
      header: ["Nº", "Data", "Comprador", "Produto", "Qtd (kg)", "Preço/kg", "Valor Total", "Carregado (kg)", "Saldo (kg)"],
      rows: mapped.map(m => [m.numero ?? "", m.data_contrato ?? "", m.comprador_nome ?? "", m.produto_nome ?? "", m.quantidade_kg ?? 0, m.preco_kg ?? 0, m.valor_total ?? 0, m.total_carregado_kg ?? 0, m.saldo_kg ?? 0]),
    }]);
    gerarRelatorioVendasPdf(mapped, `Safra: ${safra?.nome || "-"}`, { orientacao: vendasOrientacao, tamanho: vendasTamanho });
  };

  /**
   * Relatório de Vendas Sem Contrato — notas fiscais de venda autorizadas
   * sem vínculo com contrato, apenas produtos da cultura da safra escolhida.
   */
  const gerarVendasSemContrato = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }
    const vendasDiretas = await obterVendasDiretas();
    if (!vendasDiretas.length) { toast({ title: "Sem dados", description: "Nenhuma venda sem contrato encontrada para os filtros." }); return; }
    const safra = safras?.find(s => s.id === safraId);
    setPendingSheets([planilhaVendasDiretas(vendasDiretas)]);
    gerarVendasSemContratoPdf(
      vendasDiretas,
      `Safra: ${safra?.nome || "-"}  •  Período: ${periodoVendasDiretas()}`,
      { orientacao: vendasOrientacao, tamanho: vendasTamanho, periodo: periodoVendasDiretas() },
    );
  };

  /**
   * Extrato Venda da Produção — agrupado por Vendedor (inscrição) -> Comprador -> Tipo.
   */
  const gerarExtratoVendaProducao = async () => {
    if (!safraId) { toast({ title: "Filtro obrigatório", description: "Selecione a safra.", variant: "destructive" }); return; }

    const { data: safraRow } = await supabase
      .from("safras")
      .select("nome, cultura:cultura_id(nome)")
      .eq("id", safraId)
      .maybeSingle();
    const safraNome = (safraRow as any)?.nome || "-";
    const culturaNome = (safraRow as any)?.cultura?.nome || "-";

    let query = supabase
      .from("contratos_venda")
      .select(`id, numero, numero_contrato_comprador, data_contrato, quantidade_kg, preco_kg, valor_total, comprador_id, inscricao_produtor_id,
        comprador:clientes_fornecedores(nome, nome_fantasia),
        produto:produtos(nome),
        inscricao_produtor:inscricoes_produtor(inscricao_estadual, nome_fantasia, produtores(nome))`)
      .eq("safra_id", safraId);
    if (compradorId) query = query.eq("comprador_id", compradorId);
    if (inscricaoId) query = query.eq("inscricao_produtor_id", inscricaoId);
    if (dataInicial) query = query.gte("data_contrato", dataInicial);
    if (dataFinal) query = query.lte("data_contrato", dataFinal);

    const contratos = await lerTodasPaginas(offset => query.order("data_contrato").order("id").range(offset, offset + 499));
    const vendasDiretas = await obterVendasDiretas();
    if (!contratos?.length && !vendasDiretas.length) { toast({ title: "Sem dados", description: "Nenhum contrato ou venda direta encontrado." }); return; }

    // Paginate shipment batches as well as invoices; never silently cap totals.
    const remessas: { contrato_venda_id: string; kg_remessa: number | null }[] = [];
    for (let start = 0; start < contratos.length; start += 100) {
      const lote = await lerTodasPaginas(offset => supabase.from("remessas_venda")
        .select("id, contrato_venda_id, kg_remessa")
        .in("contrato_venda_id", contratos.slice(start, start + 100).map(c => c.id))
        .neq("status", "cancelada").order("id").range(offset, offset + 499));
      remessas.push(...lote);
    }
    const remessaPorContrato: Record<string, number> = {};
    (remessas || []).forEach((r: any) => {
      if (!r.contrato_venda_id) return;
      remessaPorContrato[r.contrato_venda_id] = (remessaPorContrato[r.contrato_venda_id] || 0) + (Number(r.kg_remessa) || 0);
    });

    const rows: RelExtratoVendaRow[] = (contratos || []).map((c: any) => {
      const insc = c.inscricao_produtor;
      const vendedorLabel = insc
        ? `${(insc.produtores?.nome || "SEM NOME").toUpperCase()}${insc.nome_fantasia ? ` - ${insc.nome_fantasia}` : ""} - IE: ${insc.inscricao_estadual || "-"}`
        : "SEM VENDEDOR";
      const compradorLabel = c.comprador?.nome
        ? `${c.comprador.nome}${c.comprador.nome_fantasia ? ` (${c.comprador.nome_fantasia})` : ""}`
        : "SEM COMPRADOR";
      const produtoNome = c.produto?.nome || "-";
      const qtd = Number(c.quantidade_kg) || 0;
      const remessa = remessaPorContrato[c.id] || 0;
      return {
        vendedor_key: c.inscricao_produtor_id || "sem_vendedor",
        vendedor_label: vendedorLabel,
        comprador_key: c.comprador_id || "sem_comprador",
        comprador_label: compradorLabel,
        tipo_label: /sement/i.test(produtoNome) ? "SEMENTE" : "INDUSTRIA",
        data_contrato: c.data_contrato,
        numero: (c.numero_contrato_comprador && String(c.numero_contrato_comprador).trim()) || (c.numero != null ? String(c.numero) : null),
        produto_nome: produtoNome,
        quantidade_kg: qtd,
        preco_kg: Number(c.preco_kg) || 0,
        valor_total: Number(c.valor_total) || 0,
        remessa_kg: remessa,
        saldo_kg: qtd - remessa,
      };
    });

    setPendingSheets([{
      name: "Extrato Venda Producao",
      header: ["Vendedor", "Comprador", "Tipo", "Data", "Contrato Comprador", "Produto", "Sacos", "Valor/kg", "Tonelada (kg)", "Total (R$)", "Remessa (kg)", "Saldo (kg)"],
      rows: rows.map(r => [
        r.vendedor_label, r.comprador_label, r.tipo_label, r.data_contrato ?? "", r.numero ?? "", r.produto_nome ?? "",
        Math.round(r.quantidade_kg / 60), r.preco_kg, r.quantidade_kg, r.valor_total, r.remessa_kg, r.saldo_kg,
      ]),
    }, planilhaVendasDiretas(vendasDiretas)]);

    gerarExtratoVendaProducaoPdf({
      safraNome,
      culturaNome,
      rows,
      vendasDiretas,
      periodoDiretas: periodoVendasDiretas(),
      orientacao: vendasOrientacao,
      tamanho: vendasTamanho,
    });
  };

  // ========== Management reports ==========
  const gerarDemonstrativo = async () => {
    if (!dataInicial || !dataFinal) { toast({ title: "Filtros obrigatórios", description: "Informe o período.", variant: "destructive" }); return; }
    let query = supabase.from("lancamentos_financeiros" as any)
      .select("valor, tipo, sub_centros_custo:sub_centro_custo_id(codigo, descricao, plano_contas_gerencial:centro_custo_id(codigo, descricao, tipo))")
      .gte("data_lancamento", dataInicial).lte("data_lancamento", dataFinal);
    if (granjaId) query = query.eq("granja_id", granjaId);
    if (tipoFiltro !== "ambos") query = query.eq("tipo", tipoFiltro);
    const { data, error } = await query;
    if (error) throw error;
    if (!data || data.length === 0) { toast({ title: "Sem dados", description: "Nenhum lançamento encontrado no período." }); return; }
    const lancamentos = (data as any[]).filter(l => l.sub_centros_custo?.plano_contas_gerencial).map(l => ({
      centro_codigo: l.sub_centros_custo.plano_contas_gerencial.codigo,
      centro_descricao: l.sub_centros_custo.plano_contas_gerencial.descricao,
      centro_tipo: l.sub_centros_custo.plano_contas_gerencial.tipo,
      sub_codigo: l.sub_centros_custo.codigo,
      sub_descricao: l.sub_centros_custo.descricao,
      valor: Number(l.valor),
    }));
    gerarDemonstrativoGerencialPdf({ periodo: `${fmtD(dataInicial)} a ${fmtD(dataFinal)}`, tipo: tipoFiltro, lancamentos });
  };

  const gerarDre = async () => {
    if (!dataInicial || !dataFinal) { toast({ title: "Filtros obrigatórios", description: "Informe o período.", variant: "destructive" }); return; }
    
    // 1. Fetch DRE structure
    const { data: dreContas } = await supabase.from("dre_contas").select("*").order("codigo");
    if (!dreContas || dreContas.length === 0) { toast({ title: "Sem estrutura", description: "Cadastre a estrutura do DRE primeiro." }); return; }

    // 2. Fetch all mapping data
    const [{ data: subCentros }, { data: produtosData }, { data: grupos }] = await Promise.all([
      supabase.from("sub_centros_custo").select("id, codigo_dre"),
      supabase.from("produtos").select("id, grupo_id"),
      supabase.from("grupos_produtos").select("id, codigo_dre")
    ]);

    const getDreIdFromCode = (code: string) => dreContas.find(c => c.codigo === code)?.id;

    const mapRecordToDreId = (rec: any) => {
      if (rec.dre_conta_id) return rec.dre_conta_id;
      
      // Map via sub_centro_custo
      if (rec.sub_centro_custo_id) {
        const sc = subCentros?.find(s => s.id === rec.sub_centro_custo_id);
        if (sc?.codigo_dre) return getDreIdFromCode(sc.codigo_dre);
      }

      // Map via produto -> grupo
      if (rec.produto_id) {
        const prod = produtosData?.find(p => p.id === rec.produto_id);
        if (prod?.grupo_id) {
          const grp = grupos?.find(g => g.id === prod.grupo_id);
          if (grp?.codigo_dre) return getDreIdFromCode(grp.codigo_dre);
        }
      }

      return null;
    };

    // 3. Fetch financial data from 3 sources
    const fetchPeriodData = async (start: string | null, end: string) => {
      const queries = [
        supabase.from("lancamentos_financeiros").select("valor, tipo, dre_conta_id, sub_centro_custo_id, produto_id"),
        supabase.from("contas_pagar").select("valor_pago, dre_conta_id, sub_centro_custo_id, produto_id").neq("status", "cancelado"),
        supabase.from("contas_receber").select("valor_pago, dre_conta_id, sub_centro_custo_id, produto_id").neq("status", "cancelado")
      ];

      const scopedQueries = queries.map(q => {
        let sq = q;
        if (start) {
          if ((sq as any).table === 'lancamentos_financeiros') sq = sq.gte("data_lancamento", start);
          else sq = sq.gte("data_emissao", start); // Using emission date for DRE accrual/period
        }
        if (end) {
          if ((sq as any).table === 'lancamentos_financeiros') sq = sq.lte("data_lancamento", end);
          else sq = sq.lte("data_emissao", end);
        }
        if (granjaId) sq = sq.eq("granja_id", granjaId);
        return sq;
      });

      const results = await Promise.all(scopedQueries);
      const allData: any[] = [];
      
      // Normalizar dados
      (results[0].data || []).forEach(l => allData.push({ 
        valor: Number(l.valor), 
        tipo: l.tipo, 
        dre_id: mapRecordToDreId(l) 
      }));
      (results[1].data || []).forEach(l => allData.push({ 
        valor: Number(l.valor_pago || 0), 
        tipo: 'despesa', 
        dre_id: mapRecordToDreId(l) 
      }));
      (results[2].data || []).forEach(l => allData.push({ 
        valor: Number(l.valor_pago || 0), 
        tipo: 'receita', 
        dre_id: mapRecordToDreId(l) 
      }));

      return allData.filter(d => d.dre_id);
    };

    const lancamentos = await fetchPeriodData(dataInicial, dataFinal);
    const lancamentosAnt = await fetchPeriodData(null, new Date(new Date(dataInicial).getTime() - 86400000).toISOString().split('T')[0]);

    // Cache para somas recursivas
    const memoAnt: Record<string, number> = {};
    const memoPeriodo: Record<string, number> = {};

    const getSomaRecursiva = (list: any[], contaId: string, allContas: any[], memo: Record<string, number>): number => {
      if (memo[contaId] !== undefined) return memo[contaId];
      
      let total = list.filter(l => l.dre_id === contaId)
        .reduce((s, l) => s + (l.tipo === 'receita' ? l.valor : -l.valor), 0);
      
      const children = allContas.filter(c => c.parent_id === contaId);
      children.forEach(child => {
        total += getSomaRecursiva(list, child.id, allContas, memo);
      });
      
      memo[contaId] = total;
      return total;
    };

    const contas: DreReportData["contas"] = (dreContas as any[]).map(c => {
      const saldo_anterior = getSomaRecursiva(lancamentosAnt, c.id, dreContas, memoAnt);
      const valor_periodo = getSomaRecursiva(lancamentos, c.id, dreContas, memoPeriodo);
      
      return { 
        codigo: c.codigo, 
        descricao: c.descricao, 
        nivel: c.nivel || 1, 
        saldo_anterior, 
        valor_periodo, 
        saldo_atual: saldo_anterior + valor_periodo 
      };
    });

    if (contas.every(c => c.saldo_anterior === 0 && c.valor_periodo === 0)) {
      toast({ 
        title: "Sem dados para o DRE", 
        description: "Nenhum lançamento vinculado a contas DRE foi encontrado no período selecionado.",
        variant: "default"
      });
    }

    gerarDrePdf({ periodo: `${fmtD(dataInicial)} a ${fmtD(dataFinal)}`, contas });
  };

  const gerarBensMoveis = async () => {
    if (!dataInicial || !dataFinal) { toast({ title: "Filtros obrigatórios", description: "Informe o período.", variant: "destructive" }); return; }
    const { data: gruposMaq } = await supabase.from("grupos_produtos").select("id, nome").eq("maquinas_implementos", true);
    if (!gruposMaq || gruposMaq.length === 0) { toast({ title: "Sem dados", description: "Nenhum grupo classificado como máquinas/implementos." }); return; }

    let query = supabase.from("lancamentos_financeiros" as any)
      .select("data_lancamento, descricao, valor, documento, sub_centros_custo:sub_centro_custo_id(codigo, descricao, plano_contas_gerencial:centro_custo_id(codigo, descricao))")
      .gte("data_lancamento", dataInicial).lte("data_lancamento", dataFinal).eq("tipo", "despesa");
    if (granjaId) query = query.eq("granja_id", granjaId);
    const { data: lancamentos } = await query;

    const despesas = (lancamentos as any[] || []).map(l => ({
      grupo_nome: l.sub_centros_custo?.plano_contas_gerencial?.descricao || 'Sem classificação',
      produto_nome: null,
      data_lancamento: l.data_lancamento,
      descricao: l.descricao,
      valor: Number(l.valor),
      documento: l.documento,
    }));

    if (despesas.length === 0) { toast({ title: "Sem dados", description: "Nenhuma despesa encontrada no período." }); return; }

    gerarBensMoveisPdf(despesas, `${fmtD(dataInicial)} a ${fmtD(dataFinal)}`, modoBensMoveis);
  };

  const fmtD = (d: string) => { try { const [y, m, day] = d.split('-'); return `${day}/${m}/${y}`; } catch { return d; } };


  // ========== EXTRATO CONTAS PAGAR/RECEBER POR CLIENTE/FORNECEDOR ==========
  const gerarExtratoCf = async () => {
    if (!clienteFornecedorId) {
      toast({ title: "Filtro obrigatório", description: "Selecione o cliente/fornecedor.", variant: "destructive" });
      return;
    }
    if (!dataInicial || !dataFinal) {
      toast({ title: "Filtro obrigatório", description: "Informe o período (data inicial e final).", variant: "destructive" });
      return;
    }

    const cli = clientes?.find(c => c.id === clienteFornecedorId);
    const itens: ExtratoCfItem[] = [];

    const buscarUltPagto = async (contaIds: string[], tabela: "contas_receber_baixas" | "contas_pagar_baixas") => {
      const map: Record<string, string> = {};
      if (contaIds.length === 0) return map;
      const { data } = await supabase
        .from(tabela as any)
        .select("conta_id, data_pagamento, estornada")
        .in("conta_id", contaIds)
        .eq("estornada", false)
        .order("data_pagamento", { ascending: false });
      (data || []).forEach((b: any) => {
        if (!map[b.conta_id]) map[b.conta_id] = b.data_pagamento;
      });
      return map;
    };

    if (tipoExtratoCf !== "pagar") {
      const { data: cr, error: crErr } = await supabase
        .from("contas_receber")
        .select("id, data_emissao, data_vencimento, documento, parcela, valor_original, valor_pago, juros, multa, desconto, status")
        .eq("cliente_id", clienteFornecedorId)
        .gte("data_emissao", dataInicial)
        .lte("data_emissao", dataFinal)
        .neq("status", "cancelado")
        .order("data_vencimento");
      if (crErr) throw crErr;
      const ultMap = await buscarUltPagto((cr || []).map(c => c.id), "contas_receber_baixas");
      (cr || []).forEach(c => itens.push({
        tipo: "receber",
        data_emissao: c.data_emissao,
        data_vencimento: c.data_vencimento,
        documento: c.documento,
        parcela: c.parcela,
        valor_original: Number(c.valor_original),
        valor_pago: Number(c.valor_pago),
        juros: Number(c.juros),
        multa: Number(c.multa),
        desconto: Number(c.desconto),
        status: c.status,
        data_ult_pagamento: ultMap[c.id] || null,
      }));
    }

    if (tipoExtratoCf !== "receber") {
      const { data: cp, error: cpErr } = await supabase
        .from("contas_pagar")
        .select("id, data_emissao, data_vencimento, documento, parcela, valor_original, valor_pago, juros, multa, desconto, status")
        .eq("fornecedor_id", clienteFornecedorId)
        .gte("data_emissao", dataInicial)
        .lte("data_emissao", dataFinal)
        .neq("status", "cancelado")
        .order("data_vencimento");
      if (cpErr) throw cpErr;
      const ultMap = await buscarUltPagto((cp || []).map(c => c.id), "contas_pagar_baixas");
      (cp || []).forEach(c => itens.push({
        tipo: "pagar",
        data_emissao: c.data_emissao,
        data_vencimento: c.data_vencimento,
        documento: c.documento,
        parcela: c.parcela,
        valor_original: Number(c.valor_original),
        valor_pago: Number(c.valor_pago),
        juros: Number(c.juros),
        multa: Number(c.multa),
        desconto: Number(c.desconto),
        status: c.status,
        data_ult_pagamento: ultMap[c.id] || null,
      }));
    }

    if (itens.length === 0) {
      toast({ title: "Sem dados", description: "Nenhum lançamento encontrado para o filtro." });
      return;
    }

    setPendingSheets([{
      name: "Extrato",
      header: ["Tipo", "Emissão", "Vencimento", "Documento", "Parcela", "Valor Original", "Valor Pago", "Juros", "Multa", "Desconto", "Status", "Último Pagto"],
      rows: itens.map(i => [i.tipo, i.data_emissao ?? "", i.data_vencimento ?? "", i.documento ?? "", i.parcela ?? "", i.valor_original, i.valor_pago, i.juros, i.multa, i.desconto, i.status ?? "", i.data_ult_pagamento ?? ""]),
    }]);
    gerarExtratoCfPdf({
      cliente_nome: cli?.nome || "-",
      cliente_doc: cli?.cpf_cnpj || null,
      periodo: `${fmtD(dataInicial)} a ${fmtD(dataFinal)}`,
      tipoFiltro: tipoExtratoCf,
      itens,
    });
  };

  const isGestao = tipo === "demonstrativo_gerencial" || tipo === "dre" || tipo === "bens_moveis";
  const isEstoque = tipo === "saldo_disponivel" || tipo === "depositos_geral" || tipo === "resumo_local";
  const needsSafra = !isGestao && tipo !== "extrato_cf";
  const needsProduto = tipo === "colheitas" || tipo === "depositos_geral" || tipo === "resumo_local";

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-[calc(100vw-2rem)] overflow-hidden">
        <DialogHeader className="min-w-0">
          <DialogTitle className="truncate">{titulos[tipo]}</DialogTitle>
          <DialogDescription>Selecione os filtros para gerar o relatório em PDF.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 min-w-0">
          {tipo === "vendas" && (
            <p className="text-sm text-muted-foreground">
              Somente contratos de venda da safra selecionada, com quantidade, valor, carregado e saldo.
              As vendas por NF-e sem contrato têm um relatório próprio.
            </p>
          )}
          {tipo === "vendas_sem_contrato" && (
            <p className="text-sm text-muted-foreground">
              Notas fiscais de venda autorizadas sem contrato vinculado, listando apenas os produtos da
              cultura dessa safra (ex.: safra AVEIA BRANCA 2026 traz "AVEIA INDUSTRIA" e "AVEIA BRANCA").
              Notas antigas sem safra aparecem em seção separada, pelo período de emissão.
            </p>
          )}
          {tipo === "extrato_venda_producao" && (
            <p className="text-sm text-muted-foreground">
              Inclui vendas sem contrato vinculadas à safra escolhida na nota fiscal, listando apenas
              os produtos da cultura dessa safra (ex.: safra AVEIA BRANCA 2026 traz "AVEIA INDUSTRIA" e "AVEIA BRANCA").
              Notas antigas sem safra aparecem em seção separada, pelo período de emissão.
            </p>
          )}
          {/* Safra */}
          {needsSafra && (
            <div>
              <Label>Safra *</Label>
              <ComboboxFilter
                value={safraId}
                onValueChange={setSafraId}
                options={safras?.map(s => ({ value: s.id, label: s.nome })) || []}
                placeholder="Selecione a safra"
                searchPlaceholder="Buscar safra..."
                emptyText="Nenhuma safra encontrada."
                allLabel="Todas"
              />
            </div>
          )}

          {/* Lavoura - custos da lavoura */}
          {tipo === "custos_lavoura" && (
            <div>
              <Label>Lavoura</Label>
              <ComboboxFilter
                value={lavouraId}
                onValueChange={setLavouraId}
                options={lavouras?.map(l => ({ value: l.id, label: l.nome })) || []}
                placeholder="Todas as lavouras"
                searchPlaceholder="Buscar lavoura..."
                emptyText="Nenhuma lavoura encontrada."
                allLabel="Todas"
              />
            </div>
          )}

          {/* Tipo Produtor - saldo disponível */}
          {(tipo === "saldo_disponivel" || tipo === "colheita_diaria" || tipo === "entrega_variedade" || tipo === "resumo_colheita_lavoura") && (
            <div>
              <Label>Tipo de Contrato</Label>
              <ComboboxFilter
                value={tipoProdutorFiltro}
                onValueChange={setTipoProdutorFiltro}
                options={[
                  { value: "todos", label: "Todos" },
                  { value: "1", label: "Parceria" },
                  { value: "2", label: "Arrendamento" },
                  { value: "3", label: "Terceiros" },
                ]}
                searchPlaceholder="Buscar tipo..."
              />
            </div>
          )}

          {/* Local de Entrega - colheita_diaria / saldo_disponivel */}
          {(tipo === "colheita_diaria" || tipo === "entrega_variedade" || tipo === "saldo_disponivel") && (

            <div>
              <Label>Local de Entrega</Label>
              <ComboboxFilter
                value={localEntregaId}
                onValueChange={setLocalEntregaId}
                options={(locaisEntrega || []).filter(l => l.ativo !== false).map(l => ({ value: l.id, label: `${l.nome}${l.is_sede ? " (Sede)" : ""}` }))}
                placeholder="Todos os locais"
                searchPlaceholder="Buscar local..."
                emptyText="Nenhum local encontrado."
                allLabel="Todos"
              />
            </div>
          )}


          {/* Produtor - resumo_produtor / extrato_depositos / extrato_movimentacao */}
          {(tipo === "extrato" || tipo === "resumo_produtor" || tipo === "extrato_depositos" || tipo === "extrato_movimentacao") && (
            <div>
              <Label>Produtor *</Label>
              <ComboboxFilter
                value={produtorId}
                onValueChange={(v) => { setProdutorId(v); setInscricaoId(""); }}
                options={(produtoresList || [])
                  .filter(p => p.ativo !== false)
                  .slice()
                  .sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base" }))
                  .map(p => ({ value: p.id, label: `${p.nome}${p.cpf_cnpj ? ` - ${p.cpf_cnpj}` : ''}` }))}
                placeholder="Selecione o produtor"
                searchPlaceholder="Buscar produtor..."
                emptyText="Nenhum produtor encontrado."
                popoverWidth="w-[400px]"
              />
            </div>
          )}

          {/* Inscrição (IE) opcional - extrato_depositos / extrato_movimentacao */}
          {(tipo === "extrato" || tipo === "extrato_depositos" || tipo === "extrato_movimentacao") && (
            <div>
              <Label>Inscrição (IE) — opcional</Label>
              <ComboboxFilter
                value={inscricaoId}
                onValueChange={setInscricaoId}
                options={(inscricoes || [])
                  .filter(i => i.produtores?.id === produtorId || i.produtor_id === produtorId)
                  .map(i => ({
                    value: i.id,
                    label: `${i.inscricao_estadual || "-"}${i.nome ? ` - ${i.nome}` : ''}${i.nome_fantasia ? ` (${i.nome_fantasia})` : ''}`,
                  }))}
                placeholder="Todas as IEs (relatório geral)"
                searchPlaceholder="Buscar IE..."
                emptyText={produtorId ? "Nenhuma IE encontrada." : "Selecione o produtor primeiro."}
                allLabel="Todas"
                disabled={!produtorId}
                popoverWidth="w-[400px]"
              />
            </div>
          )}

          {/* Tipo de operação - extrato / extrato_movimentacao */}
          {(tipo === "extrato" || tipo === "extrato_movimentacao") && (
            <div>
              <Label>Tipo de operação</Label>
              <ComboboxFilter
                value={operacaoFiltro}
                onValueChange={setOperacaoFiltro}
                options={OPERACOES_EXTRATO.map(o => ({ value: o.value, label: o.label }))}
                placeholder="Todas as operações"
                searchPlaceholder="Buscar operação..."
                allLabel="Todas"
              />
            </div>
          )}

          {/* Orientação e Tamanho da Página - vendas / extrato_depositos / extrato_movimentacao */}
          {(tipo === "extrato" || tipo === "vendas" || tipo === "vendas_sem_contrato" || tipo === "extrato_venda_producao" || tipo === "extrato_depositos" || tipo === "extrato_movimentacao") && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="min-w-0">
                <Label>Orientação</Label>
                <ComboboxFilter
                  value={vendasOrientacao}
                  onValueChange={(v) => setVendasOrientacao(v as "portrait" | "landscape")}
                  options={[
                    { value: "landscape", label: "Paisagem" },
                    { value: "portrait", label: "Retrato" },
                  ]}
                  searchPlaceholder="Buscar..."
                />
              </div>
              <div className="min-w-0">
                <Label>Tamanho</Label>
                <ComboboxFilter
                  value={vendasTamanho}
                  onValueChange={(v) => setVendasTamanho(v as "a4" | "a3" | "letter" | "legal")}
                  options={[
                    { value: "a4", label: "A4" },
                    { value: "a3", label: "A3" },
                    { value: "letter", label: "Carta (Letter)" },
                    { value: "legal", label: "Ofício (Legal)" },
                  ]}
                  searchPlaceholder="Buscar..."
                />
              </div>
            </div>
          )}

          {/* Cliente/Fornecedor - extrato_cf */}
          {tipo === "extrato_cf" && (
            <>
              <div>
                <Label>Cliente / Fornecedor *</Label>
                <ComboboxFilter
                  value={clienteFornecedorId}
                  onValueChange={setClienteFornecedorId}
                  options={(clientes || []).map(c => ({
                    value: c.id,
                    label: `${c.nome}${c.nome_fantasia ? ` (${c.nome_fantasia})` : ''}`,
                  }))}
                  placeholder="Selecione o cliente/fornecedor"
                  searchPlaceholder="Buscar..."
                  emptyText="Nenhum encontrado."
                  popoverWidth="w-[400px]"
                />
              </div>
              <div>
                <Label>Tipo de Conta</Label>
                <ComboboxFilter
                  value={tipoExtratoCf}
                  onValueChange={(v) => setTipoExtratoCf(v as any)}
                  options={[
                    { value: "ambos", label: "A Receber e A Pagar" },
                    { value: "receber", label: "Apenas A Receber" },
                    { value: "pagar", label: "Apenas A Pagar" },
                  ]}
                  searchPlaceholder="Buscar tipo..."
                />
              </div>
            </>
          )}

          {/* Produto */}
          {needsProduto && (
            <div>
              <Label>Produto</Label>
              <ComboboxFilter
                value={produtoId}
                onValueChange={setProdutoId}
                options={produtos?.map(p => ({ value: p.id, label: p.nome })) || []}
                searchPlaceholder="Buscar produto..."
                emptyText="Nenhum produto encontrado."
              />
            </div>
          )}

          {/* Silo - colheitas */}
          {tipo === "colheitas" && (
            <div>
              <Label>Silo</Label>
              <ComboboxFilter
                value={siloId}
                onValueChange={setSiloId}
                options={silos?.map(s => ({ value: s.id, label: s.nome })) || []}
                searchPlaceholder="Buscar silo..."
                emptyText="Nenhum silo encontrado."
              />
            </div>
          )}

          {/* Vendedor (Inscrição) - extrato venda produção */}
          {tipo === "extrato_venda_producao" && (
            <div className="min-w-0">
              <Label>Vendedor (Inscrição)</Label>
              <ComboboxFilter
                value={inscricaoId}
                onValueChange={setInscricaoId}
                options={(inscricoes || [])
                  .map(i => ({
                    value: i.id,
                    label: `${i.produtores?.nome || "Sem nome"} - IE: ${i.inscricao_estadual || "-"}`,
                  }))}
                placeholder="Todos os vendedores"
                searchPlaceholder="Buscar vendedor..."
                emptyText="Nenhum vendedor encontrado."
                allLabel="Todos"
                popoverWidth="w-[400px]"
              />
            </div>
          )}

          {/* Comprador - vendas */}
          {(tipo === "vendas" || tipo === "vendas_sem_contrato" || tipo === "extrato_venda_producao") && (
            <div className="min-w-0">
              <Label>Comprador</Label>
              <ComboboxFilter
                value={compradorId}
                onValueChange={setCompradorId}
                options={compradores.map(c => ({ value: c.id, label: c.nome + (c.nome_fantasia ? ` (${c.nome_fantasia})` : '') }))}
                searchPlaceholder="Buscar comprador..."
                emptyText="Nenhum comprador encontrado."
                popoverWidth="w-[350px]"
              />
            </div>
          )}




          {/* Granja - management reports */}
          {isGestao && (
            <div>
              <Label>Granja</Label>
              <ComboboxFilter
                value={granjaId}
                onValueChange={setGranjaId}
                options={granjas?.map(g => ({ value: g.id, label: g.razao_social })) || []}
                searchPlaceholder="Buscar granja..."
                emptyText="Nenhuma granja encontrada."
                allLabel="Todas"
              />
            </div>
          )}

          {/* Tipo - demonstrativo gerencial */}
          {tipo === "demonstrativo_gerencial" && (
            <div>
              <Label>Tipo</Label>
              <ComboboxFilter
                value={tipoFiltro}
                onValueChange={setTipoFiltro}
                options={[
                  { value: 'ambos', label: 'Receitas e Despesas' },
                  { value: 'receita', label: 'Apenas Receitas' },
                  { value: 'despesa', label: 'Apenas Despesas' },
                ]}
                searchPlaceholder="Buscar tipo..."
              />
            </div>
          )}

          {/* Modo - bens móveis */}
          {tipo === "bens_moveis" && (
            <div>
              <Label>Modo do Relatório</Label>
              <ComboboxFilter
                value={modoBensMoveis}
                onValueChange={setModoBensMoveis}
                options={[
                  { value: 'geral_discriminado', label: 'Geral Discriminado' },
                  { value: 'geral_totais', label: 'Geral Totais' },
                ]}
                searchPlaceholder="Buscar modo..."
              />
            </div>
          )}

          {/* Período */}
          {!isEstoque && tipo !== "extrato" && tipo !== "resumo_produtor" && tipo !== "resumo_colheita_lavoura" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="min-w-0"><Label>Data Inicial {(isGestao || tipo === "extrato_cf") && '*'}</Label><Input type="date" value={dataInicial} onChange={e => setDataInicial(e.target.value)} /></div>
              <div className="min-w-0"><Label>Data Final {(isGestao || tipo === "extrato_cf") && '*'}</Label><Input type="date" value={dataFinal} onChange={e => setDataFinal(e.target.value)} /></div>
            </div>
          )}

          <Button onClick={gerarRelatorio} disabled={loading} className="w-full">
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileDown className="h-4 w-4 mr-2" />}
            Gerar Relatório
          </Button>
        </div>
      </DialogContent>
    </Dialog>

    <PreviewRelatorioDialog
      payload={previewPayload}
      open={previewOpen}
      onOpenChange={(o) => {
        setPreviewOpen(o);
        if (!o) setPreviewPayload(null);
      }}
    />
    </>
  );
}

