import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Loader2, CheckCircle2, XCircle, AlertCircle, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { traduzirRejeicaoSefaz, extrairErrosDetalhados, type ErroDetalhadoSefaz } from "@/lib/sefazRejeicoes";
import { DetalhesErrosSefaz } from "@/components/notas-fiscais/DetalhesErrosSefaz";
import { useFocusNfe } from "@/hooks/useFocusNfe";
import type { NotaFiscalData, NotaFiscalItemData } from "@/lib/focusNfeMapper";
import { RemessaVenda, useUpdateRemessaVenda } from "@/hooks/useRemessasVenda";
import { ContratoVenda } from "@/hooks/useContratosVenda";
import { buildInfoComplementarRemessa } from "@/lib/infoComplementarRemessa";

interface EmitirNfeAutomaticoDialogProps {
  remessa: RemessaVenda | null;
  contrato: ContratoVenda | null;
  contratoId: string;
  onClose: () => void;
  onSuccess: () => void;
}

type EmissionStep = "idle" | "loading_data" | "creating_nfe" | "creating_item" | "sending" | "polling" | "success" | "error";

interface EmissionStatus {
  step: EmissionStep;
  message: string;
  progress: number;
  details?: string;
  erros?: ErroDetalhadoSefaz[];
  notaFiscalId?: string;
}

export function EmitirNfeAutomaticoDialog({
  remessa,
  contrato,
  contratoId,
  onClose,
  onSuccess,
}: EmitirNfeAutomaticoDialogProps) {
  const navigate = useNavigate();
  const [status, setStatus] = useState<EmissionStatus>({
    step: "idle",
    message: "",
    progress: 0,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const updateRemessa = useUpdateRemessaVenda();
  const focusNfe = useFocusNfe();

  const cleanDigits = (value: string | null | undefined, maxLen?: number): string | null => {
    if (!value) return null;
    const digits = value.replace(/\D/g, "");
    const trimmed = maxLen ? digits.slice(0, maxLen) : digits;
    return trimmed.length ? trimmed : null;
  };

  const handleEmitir = async () => {
    if (!remessa || !contrato) return;

    setIsProcessing(true);
    setStatus({ step: "loading_data", message: "Carregando dados...", progress: 10 });

    try {
      // 1. Buscar dados completos necessários para a NFe
      setStatus({ step: "loading_data", message: "Buscando dados do contrato e remessa...", progress: 15 });

      // Refetch do contrato para garantir dados atualizados (modalidade_frete etc.)
      const { data: contratoAtual, error: contratoErr } = await supabase
        .from("contratos_venda")
        .select("*")
        .eq("id", contrato.id)
        .single();
      if (contratoErr || !contratoAtual) {
        throw new Error("Contrato não encontrado");
      }
      // Mesclar dados atuais preservando joins do prop
      const contratoData = { ...contrato, ...contratoAtual };

      // Buscar inscrição do produtor com dados completos
      const { data: inscricao, error: inscricaoError } = await supabase
        .from("inscricoes_produtor")
        .select(`
          *,
          produtores(nome),
          granjas(id, razao_social, nome_fantasia)
        `)
        .eq("id", contrato.inscricao_produtor_id)
        .single();

      if (inscricaoError || !inscricao) {
        throw new Error("Inscrição do produtor não encontrada");
      }

      // Buscar emitente pela inscrição do produtor (cada sócio tem o seu)
      const { data: emitente, error: emitenteError } = await supabase
        .from("emitentes_nfe")
        .select("*")
        .eq("inscricao_produtor_id", inscricao.id)
        .eq("ativo", true)
        .maybeSingle();

      if (emitenteError || !emitente) {
        throw new Error("Emitente NF-e não configurado para esta inscrição do produtor. Cadastre o emitente em FISCAL → Emitentes NF-e vinculado a esta inscrição.");
      }

      if (!emitente.api_configurada) {
        throw new Error("Configure a API do emitente antes de emitir NFe.");
      }

      // Buscar comprador completo para pegar UF
      const { data: comprador, error: compradorError } = await supabase
        .from("clientes_fornecedores")
        .select("*")
        .eq("id", contrato.comprador_id)
        .single();

      if (compradorError || !comprador) {
        throw new Error("Comprador do contrato não encontrado.");
      }

      // Buscar CFOP: Exportação (5501/6501) > Remessa Depósito (5905/6905) > Venda (5101/6101)
      const ufDestino = remessa.local_entrega_uf || contratoData.local_entrega_uf || comprador.uf;
      const ufEmitente = inscricao.uf;
      
      let cfopCodigo = ufDestino === ufEmitente ? "5101" : "6101";
      let naturezaOperacao = "VENDA DE PRODUÇÃO DO ESTABELECIMENTO";

      if (contratoData.exportacao) {
        cfopCodigo = ufDestino === ufEmitente ? "5501" : "6501";
        naturezaOperacao = "REMESSA COM FIM ESPECIFICO DE EXPORTACAO";
      } else if (contratoData.remessa_deposito) {
        // Se for Remessa para Depósito
        cfopCodigo = ufDestino === ufEmitente ? "5905" : "6905";
        naturezaOperacao = "REMESSA PARA DEPOSITO";
      }

      const { data: cfop, error: cfopError } = await supabase
        .from("cfops")
        .select("*")
        .eq("codigo", cfopCodigo)
        .eq("ativo", true)
        .single();

      if (cfopError || !cfop) {
        throw new Error(`CFOP ${cfopCodigo} não encontrado ou inativo.`);
      }


      // Buscar produto completo
      const { data: produto, error: produtoError } = await supabase
        .from("produtos")
        .select("*, unidades_medida(*)")
        .eq("id", contrato.produto_id)
        .single();

      if (produtoError || !produto) {
        throw new Error("Produto do contrato não encontrado.");
      }

      // Buscar transportadora se houver
      let transportadora = null;
      if (remessa.transportadora_id) {
        const { data: transp } = await supabase
          .from("transportadoras")
          .select("*")
          .eq("id", remessa.transportadora_id)
          .single();
        transportadora = transp;
      }

      // Antes de gerar outra nota: se uma tentativa anterior desta remessa já foi
      // autorizada pela SEFAZ (retorno lento/timeout), religar em vez de emitir de novo.
      const { data: remessaAtual } = await supabase
        .from("remessas_venda")
        .select("nota_fiscal_tentativa_id")
        .eq("id", remessa.id)
        .maybeSingle();
      const filtroOrigem = remessaAtual?.nota_fiscal_tentativa_id
        ? `remessa_venda_id.eq.${remessa.id},id.eq.${remessaAtual.nota_fiscal_tentativa_id}`
        : `remessa_venda_id.eq.${remessa.id}`;
      const { data: notaJaAutorizada } = await supabase
        .from("notas_fiscais")
        .select("id, numero")
        .or(filtroOrigem)
        .in("status", ["autorizada", "autorizado"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (notaJaAutorizada) {
        await updateRemessa.mutateAsync({
          id: remessa.id,
          nota_fiscal_id: notaJaAutorizada.id,
          status: "carregado_nfe",
        });
        setStatus({
          step: "success",
          message: "NFe já autorizada para esta remessa",
          progress: 100,
          details: `A NF-e nº ${notaJaAutorizada.numero ?? ""} já havia sido autorizada. A remessa foi vinculada a ela.`,
          notaFiscalId: notaJaAutorizada.id,
        });
        toast.success("Esta remessa já tinha NF-e autorizada. Vínculo atualizado.");
        onSuccess();
        return;
      }

      setStatus({ step: "creating_nfe", message: "Verificando numeração...", progress: 25 });

      // 2. Buscar próximo número de NFe disponível para o emitente/série
      const serieNfe = emitente.serie_nfe || 1;
      
      // Buscar o maior número já usado para este emitente/série
      const { data: ultimaNfe } = await supabase
        .from("notas_fiscais")
        .select("numero")
        .eq("emitente_id", emitente.id)
        .eq("serie", serieNfe)
        .not("numero", "is", null)
        .order("numero", { ascending: false })
        .limit(1)
        .single();

      // Usar o maior entre: último número no banco OU numero_atual_nfe do emitente
      const ultimoNumeroUsado = Math.max(
        ultimaNfe?.numero || 0,
        emitente.numero_atual_nfe || 0
      );
      const proximoNumero = ultimoNumeroUsado + 1;

      console.log("Próximo número NFe:", proximoNumero, "Série:", serieNfe);

      // IMPORTANTE: Atualizar numero_atual_nfe ANTES de criar a nota para reservar o número.
      // Nunca regride — compara com valor fresco no banco para evitar duplicidade.
      const { data: emitAtual } = await supabase
        .from("emitentes_nfe")
        .select("numero_atual_nfe")
        .eq("id", emitente.id)
        .maybeSingle();
      const numeroAtualNoBanco = Number(emitAtual?.numero_atual_nfe || 0);
      if (proximoNumero > numeroAtualNoBanco) {
        const { error: updateNumeroError } = await supabase
          .from("emitentes_nfe")
          .update({ numero_atual_nfe: proximoNumero })
          .eq("id", emitente.id);
        if (updateNumeroError) {
          console.warn("Aviso: não foi possível atualizar numero_atual_nfe:", updateNumeroError.message);
        }
      }

      setStatus({ step: "creating_nfe", message: "Criando nota fiscal...", progress: 30 });

      // 3. Criar a nota fiscal
      const valorTotal = Number((Number(remessa.valor_nota) || (remessa.kg_nota || 0) * (contrato.preco_kg || 0)).toFixed(2));
      const kgNota = remessa.kg_nota || remessa.kg_remessa || 0;

      // Montar informações complementares (função utilitária compartilhada com o dialog de edição)
      const infoComplementar = buildInfoComplementarRemessa({
        contrato,
        remessa,
        transportadora,
      });

      // Definir dados de transporte da DANFE:
      // - Se houver transportadora cadastrada: usar dados dela
      // - Se NÃO houver, mas houver motorista: usar motorista+CPF como transportador
      // - Caso contrário: null
      const transpNome = transportadora?.nome || remessa.motorista || null;
      const transpDocLimpo = transportadora?.cpf_cnpj
        ? cleanDigits(transportadora.cpf_cnpj, 14)
        : remessa.motorista_cpf
          ? cleanDigits(remessa.motorista_cpf, 11)
          : null;
      const transpIe = transportadora?.inscricao_estadual
        ? cleanDigits(transportadora.inscricao_estadual, 14)
        : null;
      const transpEndereco = transportadora?.logradouro
        ? `${transportadora.logradouro}, ${transportadora.numero || "S/N"}`
        : null;
      const transpCidade = transportadora?.cidade || null;
      // UF do transportador é obrigatória para a SEFAZ sempre que houver transportador.
      // Quando o transportador é o próprio motorista (sem cadastro), usamos como
      // fallback a UF da placa e, na falta dela, a UF da inscrição/emitente.
      const transpUf = transpNome
        ? transportadora?.uf || remessa.uf_placa || inscricao?.uf || null
        : null;


      const notaFiscalData = {
        emitente_id: emitente.id,
        // Remessa de origem: o banco usa para religar a remessa quando a SEFAZ autoriza
        remessa_venda_id: remessa.id,
        granja_id: inscricao.granja_id,
        inscricao_produtor_id: contrato.inscricao_produtor_id,
        cliente_fornecedor_id: contrato.comprador_id,
        natureza_operacao: naturezaOperacao || cfop.natureza_operacao || "VENDA DE PRODUÇÃO DO ESTABELECIMENTO",
        data_emissao: new Date().toISOString(),
        operacao: 1, // Saída
        finalidade: 1, // Normal
        cfop_id: cfop.id,
        // Numeração automática
        numero: proximoNumero,
        serie: serieNfe,
        dest_tipo: comprador.tipo_pessoa === "fisica" ? "PF" : "PJ",
        dest_cpf_cnpj: cleanDigits(comprador.cpf_cnpj, 14),
        dest_nome: comprador.nome,
        dest_ie: cleanDigits(comprador.inscricao_estadual, 14),
        dest_email: comprador.email || null,
        dest_telefone: cleanDigits(comprador.telefone || comprador.celular, 14),
        dest_logradouro: comprador.logradouro,
        dest_numero: comprador.numero,
        dest_complemento: comprador.complemento,
        dest_bairro: comprador.bairro,
        dest_cidade: comprador.cidade,
        dest_uf: comprador.uf,
        dest_cep: cleanDigits(comprador.cep, 8),
        ind_consumidor_final: 0,
        ind_presenca: 9, // Não se aplica
        modalidade_frete: contratoData.modalidade_frete ?? 9,
        forma_pagamento: 1, // A prazo
        tipo_pagamento: "90", // Sem pagamento
        info_complementar: infoComplementar,
        status: "rascunho",
        total_produtos: valorTotal,
        total_nota: valorTotal,
        valor_pagamento: valorTotal,
        // Transporte
        transp_nome: transpNome,
        transp_cpf_cnpj: transpDocLimpo,
        transp_ie: transpIe,
        transp_endereco: transpEndereco,
        transp_cidade: transpCidade,
        transp_uf: transpUf,
        veiculo_placa: remessa.placa ? remessa.placa.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 7) : null,
        veiculo_uf: remessa.uf_placa || null,
        volumes_quantidade: 1,
        volumes_especie: "GRANEL",
        volumes_peso_bruto: remessa.peso_bruto || null,
        volumes_peso_liquido: kgNota,
      };

      const { data: notaFiscal, error: nfError } = await supabase
        .from("notas_fiscais")
        .insert(notaFiscalData)
        .select()
        .single();

      if (nfError || !notaFiscal) {
        throw new Error(`Erro ao criar nota fiscal: ${nfError?.message}`);
      }

      // Vincular a nota à remessa IMEDIATAMENTE (antes do retorno da SEFAZ).
      // Isso evita emissões duplicadas e garante que correções/reemissões feitas
      // pelo painel de Notas Fiscais atualizem o status da remessa via trigger.
      try {
        await supabase
          .from("remessas_venda")
          // nota_fiscal_tentativa_id nunca é limpo: permite ao banco religar a
          // remessa se a SEFAZ autorizar depois de um falso timeout.
          .update({ nota_fiscal_id: notaFiscal.id, nota_fiscal_tentativa_id: notaFiscal.id })
          .eq("id", remessa.id);
      } catch (linkError) {
        console.error("Falha ao vincular NFe à remessa:", linkError);
      }

      setStatus({ step: "creating_item", message: "Adicionando item à nota...", progress: 45, notaFiscalId: notaFiscal.id });

      // 3. Criar o item da nota fiscal
      // Converter quantidade e valor unitário conforme a unidade do produto.
      // Preços/kg são armazenados em KG; se a unidade for TONELADA, converter.
      const unidadeSigla = (produto.unidades_medida?.sigla || produto.unidades_medida?.codigo || "KG").toString().toUpperCase();
      const unidadeDescricao = (produto.unidades_medida?.descricao || "").toString().toUpperCase();
      const isTonelada = unidadeSigla === "TON" || unidadeSigla === "T" || unidadeDescricao.includes("TONELADA");
      const quantidadeItem = isTonelada ? kgNota / 1000 : kgNota;
      const precoKg = contrato.preco_kg || 0;
      const valorUnitarioItem = isTonelada ? precoKg * 1000 : precoKg;

      const itemData = {
        nota_fiscal_id: notaFiscal.id,
        numero_item: 1,
        produto_id: produto.id,
        codigo: produto.codigo || "0001",
        descricao: produto.nome,
        ncm: produto.ncm || "10019100", // NCM padrão para trigo
        cfop: cfop.codigo,
        unidade: unidadeSigla,
        quantidade: quantidadeItem,
        valor_unitario: valorUnitarioItem,
        valor_total: valorTotal,
        valor_desconto: 0,
        origem: 0, // Nacional
        // Prioridade CST: 1º Produto, 2º Emitente (regime tributário), 3º CFOP, 4º Fallback
        cst_icms: produto.cst_icms || emitente.cst_icms_padrao || cfop.cst_icms_padrao || "00",
        aliq_icms: emitente.aliq_icms_padrao || 0,
        base_icms: valorTotal,
        valor_icms: valorTotal * ((emitente.aliq_icms_padrao || 0) / 100),
        cst_pis: produto.cst_pis || emitente.cst_pis_padrao || cfop.cst_pis_padrao || "08",
        aliq_pis: ["01","02","05"].includes(produto.cst_pis || emitente.cst_pis_padrao || cfop.cst_pis_padrao || "08") ? (emitente.aliq_pis_padrao || 0) : 0,
        base_pis: ["01","02","05"].includes(produto.cst_pis || emitente.cst_pis_padrao || cfop.cst_pis_padrao || "08") ? valorTotal : 0,
        valor_pis: ["01","02","05"].includes(produto.cst_pis || emitente.cst_pis_padrao || cfop.cst_pis_padrao || "08") ? valorTotal * ((emitente.aliq_pis_padrao || 0) / 100) : 0,
        cst_cofins: produto.cst_cofins || emitente.cst_cofins_padrao || cfop.cst_cofins_padrao || "08",
        aliq_cofins: ["01","02","05"].includes(produto.cst_cofins || emitente.cst_cofins_padrao || cfop.cst_cofins_padrao || "08") ? (emitente.aliq_cofins_padrao || 0) : 0,
        base_cofins: ["01","02","05"].includes(produto.cst_cofins || emitente.cst_cofins_padrao || cfop.cst_cofins_padrao || "08") ? valorTotal : 0,
        valor_cofins: ["01","02","05"].includes(produto.cst_cofins || emitente.cst_cofins_padrao || cfop.cst_cofins_padrao || "08") ? valorTotal * ((emitente.aliq_cofins_padrao || 0) / 100) : 0,
        // Reforma Tributária - herdar do produto, com fallback para CFOP e emitente
        cst_ibs: produto.cst_ibs || cfop.cst_ibs_padrao || emitente.cst_ibs_padrao || null,
        cclass_trib_ibs: (produto as any).cclass_trib_ibs || (emitente as any).cclass_trib_ibs_padrao || null,
        base_ibs: valorTotal,
        aliq_ibs: emitente.aliq_ibs_padrao || 0,
        valor_ibs: valorTotal * ((emitente.aliq_ibs_padrao || 0) / 100),
        cst_cbs: produto.cst_cbs || cfop.cst_cbs_padrao || emitente.cst_cbs_padrao || null,
        cclass_trib_cbs: (produto as any).cclass_trib_cbs || (emitente as any).cclass_trib_cbs_padrao || null,
        base_cbs: valorTotal,
        aliq_cbs: emitente.aliq_cbs_padrao || 0,
        valor_cbs: valorTotal * ((emitente.aliq_cbs_padrao || 0) / 100),
        cst_is: (produto as any).cst_is || (cfop as any).cst_is_padrao || (emitente as any).cst_is_padrao || null,
      };

      const { error: itemError } = await supabase
        .from("notas_fiscais_itens")
        .insert(itemData);

      if (itemError) {
        throw new Error(`Erro ao criar item da nota: ${itemError.message}`);
      }

      setStatus({ step: "sending", message: "Enviando para SEFAZ...", progress: 60, notaFiscalId: notaFiscal.id });

      // 4. Preparar dados para emissão
      const notaDataForEmission: NotaFiscalData = {
        id: notaFiscal.id,
        data_emissao: notaFiscalData.data_emissao,
        natureza_operacao: notaFiscalData.natureza_operacao,
        operacao: notaFiscalData.operacao,
        finalidade: notaFiscalData.finalidade,
        ind_consumidor_final: notaFiscalData.ind_consumidor_final,
        ind_presenca: notaFiscalData.ind_presenca,
        modalidade_frete: notaFiscalData.modalidade_frete,
        forma_pagamento: notaFiscalData.forma_pagamento,
        info_complementar: notaFiscalData.info_complementar,
        info_fisco: null,
        dest_cpf_cnpj: notaFiscalData.dest_cpf_cnpj,
        dest_nome: notaFiscalData.dest_nome,
        dest_ie: notaFiscalData.dest_ie,
        dest_logradouro: notaFiscalData.dest_logradouro,
        dest_numero: notaFiscalData.dest_numero,
        dest_bairro: notaFiscalData.dest_bairro,
        dest_cidade: notaFiscalData.dest_cidade,
        dest_uf: notaFiscalData.dest_uf,
        dest_cep: notaFiscalData.dest_cep,
        dest_tipo: notaFiscalData.dest_tipo,
        dest_email: notaFiscalData.dest_email,
        dest_telefone: notaFiscalData.dest_telefone,
        // Transporte
        transp_nome: notaFiscalData.transp_nome,
        transp_cpf_cnpj: notaFiscalData.transp_cpf_cnpj,
        transp_ie: notaFiscalData.transp_ie,
        transp_endereco: notaFiscalData.transp_endereco,
        transp_cidade: notaFiscalData.transp_cidade,
        transp_uf: notaFiscalData.transp_uf,
        veiculo_placa: notaFiscalData.veiculo_placa,
        veiculo_uf: notaFiscalData.veiculo_uf,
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
        emitente: { crt: emitente.crt },
      };


      const itensDataForEmission: NotaFiscalItemData[] = [{
        numero_item: itemData.numero_item,
        codigo: itemData.codigo,
        descricao: itemData.descricao,
        ncm: itemData.ncm,
        cfop: itemData.cfop,
        unidade: itemData.unidade,
        quantidade: itemData.quantidade,
        valor_unitario: itemData.valor_unitario,
        valor_total: itemData.valor_total,
        valor_desconto: itemData.valor_desconto,
        origem: itemData.origem,
        cst_icms: itemData.cst_icms,
        modalidade_bc_icms: 3, // Valor da operação
        base_icms: itemData.base_icms,
        aliq_icms: itemData.aliq_icms,
        valor_icms: itemData.valor_icms,
        cst_pis: itemData.cst_pis,
        base_pis: itemData.base_pis,
        aliq_pis: itemData.aliq_pis,
        valor_pis: itemData.valor_pis,
        cst_cofins: itemData.cst_cofins,
        base_cofins: itemData.base_cofins,
        aliq_cofins: itemData.aliq_cofins,
        valor_cofins: itemData.valor_cofins,
        cst_ipi: null,
        base_ipi: null,
        aliq_ipi: null,
        valor_ipi: null,
        valor_frete: null,
        valor_seguro: null,
        valor_outros: null,
        // Reforma Tributária
        cst_ibs: itemData.cst_ibs,
        base_ibs: itemData.base_ibs,
        aliq_ibs: itemData.aliq_ibs,
        valor_ibs: itemData.valor_ibs,
        cclass_trib_ibs: itemData.cclass_trib_ibs,
        cst_cbs: itemData.cst_cbs,
        base_cbs: itemData.base_cbs,
        aliq_cbs: itemData.aliq_cbs,
        valor_cbs: itemData.valor_cbs,
        cclass_trib_cbs: itemData.cclass_trib_cbs,
        cst_is: (itemData as any).cst_is,
        base_is: null,
        aliq_is: null,
        valor_is: null,
      }];

      // 5. Emitir a NFe
      const emitResult = await focusNfe.emitirNfe(notaFiscal.id, notaDataForEmission, itensDataForEmission);

      if (!emitResult.success) {
        // Antes de desfazer, conferir se a nota não foi autorizada mesmo assim
        // (resposta lenta/timeout do provedor).
        const { data: notaAtual } = await supabase
          .from("notas_fiscais")
          .select("status")
          .eq("id", notaFiscal.id)
          .maybeSingle();
        const st = String(notaAtual?.status || "").toLowerCase();
        if (st === "autorizada" || st === "autorizado") {
          await supabase
            .from("remessas_venda")
            .update({ nota_fiscal_id: notaFiscal.id, status: "carregado_nfe" })
            .eq("id", remessa.id);
          setStatus({ step: "success", message: "NFe autorizada com sucesso!", progress: 100, notaFiscalId: notaFiscal.id });
          toast.success("NFe autorizada (confirmada após demora do provedor).");
          onSuccess();
          return;
        }
        // Não autorizada: desfazer o vínculo para permitir nova tentativa.
        // Se a SEFAZ autorizar depois, o banco religa automaticamente.
        await supabase
          .from("remessas_venda")
          .update({ nota_fiscal_id: null, status: "carregado" })
          .eq("id", remessa.id);
        setStatus({
          step: "error",
          message: "Erro ao emitir NFe",
          progress: 100,
          details: emitResult.error || "Erro desconhecido",
          erros: extrairErrosDetalhados(emitResult),
          notaFiscalId: notaFiscal.id,
        });
        return;
      }

      setStatus({ step: "polling", message: "Aguardando autorização da SEFAZ...", progress: 75, notaFiscalId: notaFiscal.id });

      // 6. Polling para aguardar autorização
      const ref = emitResult.ref;
      if (ref) {
        const pollResult = await focusNfe.pollStatus(ref, notaFiscal.id, 30, 3000);
        const finalStatus = (pollResult.data as Record<string, unknown>)?.status as string;

        if (finalStatus === "autorizado" || finalStatus === "autorizada") {
          // Atualizar remessa com nota_fiscal_id e status
          await updateRemessa.mutateAsync({
            id: remessa.id,
            nota_fiscal_id: notaFiscal.id,
            status: "carregado_nfe",
          });

          // Nota: numero_atual_nfe já foi atualizado ANTES de criar a NFe (linha ~185)

          setStatus({
            step: "success",
            message: "NFe autorizada com sucesso!",
            progress: 100,
            notaFiscalId: notaFiscal.id,
          });

          toast.success("NFe emitida e autorizada com sucesso!");
          onSuccess();
        } else {
          const motivo = (pollResult.data as Record<string, unknown>)?.mensagem_sefaz as string ||
            (pollResult.data as Record<string, unknown>)?.motivo_status as string ||
            "NFe não foi autorizada";
          const motivoTraduzido = traduzirRejeicaoSefaz(
            motivo,
            (pollResult.data as Record<string, unknown>)?.codigo_status as string
          );

          setStatus({
            step: "error",
            message: "NFe rejeitada pela SEFAZ",
            progress: 100,
            details: motivoTraduzido,
            erros: extrairErrosDetalhados(pollResult),
            notaFiscalId: notaFiscal.id,
          });
        }
      } else {
        // Sem ref, verificar se foi criada com sucesso
        setStatus({
          step: "success",
          message: "NFe enviada para processamento",
          progress: 100,
          details: "Verifique o status no módulo de notas fiscais",
          notaFiscalId: notaFiscal.id,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      setStatus({
        step: "error",
        message: "Erro ao emitir NFe",
        progress: 100,
        details: message,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenNfe = () => {
    if (status.notaFiscalId) {
      navigate(`/notas-fiscais/${status.notaFiscalId}`);
    }
  };

  const getStepIcon = () => {
    switch (status.step) {
      case "success":
        return <CheckCircle2 className="h-12 w-12 text-green-500" />;
      case "error":
        return <XCircle className="h-12 w-12 text-destructive" />;
      default:
        return <Loader2 className="h-12 w-12 text-primary animate-spin" />;
    }
  };

  if (!remessa) return null;

  return (
    <Dialog open={!!remessa} onOpenChange={() => !isProcessing && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Emitir NF-e - Remessa #{remessa.codigo}</DialogTitle>
        </DialogHeader>

        <div className="py-6">
          {status.step === "idle" ? (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Emissão Automática</AlertTitle>
                <AlertDescription>
                  Será criada uma NF-e com os dados do contrato e da remessa selecionada.
                  A nota será transmitida automaticamente à SEFAZ.
                </AlertDescription>
              </Alert>

              <div className="text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantidade:</span>
                  <span className="font-medium">{remessa.kg_nota?.toLocaleString("pt-BR")} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Valor:</span>
                  <span className="font-medium">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(remessa.valor_nota || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Comprador:</span>
                  <span className="font-medium">{contrato?.comprador?.nome}{contrato?.comprador?.nome_fantasia ? ` (${contrato.comprador.nome_fantasia})` : ''}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col items-center gap-4">
                {getStepIcon()}
                <div className="text-center">
                  <p className="font-medium">{status.message}</p>
                  {status.details && (
                    <p className="text-sm text-muted-foreground mt-1">{status.details}</p>
                  )}
                </div>
              </div>

              {status.step === "error" && (
                <div className="text-left">
                  <DetalhesErrosSefaz erros={status.erros} defaultAberto />
                </div>
              )}


              {status.step !== "success" && status.step !== "error" && (
                <Progress value={status.progress} className="h-2" />
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          {status.step === "idle" && (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button onClick={handleEmitir} disabled={isProcessing}>
                Emitir NFe
              </Button>
            </>
          )}

          {status.step === "success" && (
            <Button onClick={onClose}>
              Fechar
            </Button>
          )}

          {status.step === "error" && (
            <>
              <Button variant="outline" onClick={onClose}>
                Fechar
              </Button>
              {status.notaFiscalId && (
                <Button onClick={handleOpenNfe}>
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Abrir NFe
                </Button>
              )}
            </>
          )}

          {status.step !== "idle" && status.step !== "success" && status.step !== "error" && (
            <Button disabled>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processando...
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
