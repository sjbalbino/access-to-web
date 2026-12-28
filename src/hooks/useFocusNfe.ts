import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { mapNotaToFocusNfe, validateNotaForEmission, validarIbsCbsItens, type IbsCbsItemIssue, type NotaFiscalData, type NotaFiscalItemData, type NotaReferenciadaData } from "@/lib/focusNfeMapper";
import { traduzirRejeicaoSefaz, extrairErrosDetalhados } from "@/lib/sefazRejeicoes";


export interface FocusNfeResult {
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
  details?: Record<string, unknown>;
  ref?: string;
}

// Roteamento multi-provedor: resolve o nome da edge function conforme o
// api_provider do emitente da nota ("focusnfe" → focus-nfe-*, "acbrapi" → acbr-api-*, "unimake" → unimake-api-*).
function nomeFuncaoParaProvider(focusName: string, provider: string): string {
  if (provider === "unimake") return focusName.replace("focus-nfe", "unimake-api");
  if (provider === "acbrapi") return focusName.replace("focus-nfe", "acbr-api");
  if (provider === "focusnfe") return focusName;
  throw new Error("Provedor fiscal não configurado. Confira o cadastro do emitente.");
}

const FOCUS_REF_REGEX = /^nfe_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}_\d+_/i;

export function detectarProvedorOrigemNota(uuidApi: string | null | undefined): string | null {
  if (uuidApi && FOCUS_REF_REGEX.test(uuidApi)) return "focusnfe";
  return null;
}

export async function resolverFuncaoPorNota(notaFiscalId: string | undefined, focusName: string): Promise<string> {
  if (!notaFiscalId) throw new Error("Informe a nota fiscal para identificar o provedor.");
  // Não cachear: o emitente pode mudar ou ser vinculado depois de abrir a tela.
  const { data: row, error } = await supabase
    .from("notas_fiscais")
    .select("emitente_id, inscricao_produtor_id, status, uuid_api, emitentes_nfe!notas_fiscais_emitente_id_fkey(api_provider)")
    .eq("id", notaFiscalId)
    .maybeSingle();
  if (error) throw new Error("Não foi possível conferir o emitente da nota. Tente novamente.");
  if (!row) throw new Error("Nota fiscal não encontrada ou sem permissão de acesso.");

  if (focusName === "focus-nfe-download") {
    const origem = detectarProvedorOrigemNota(row.uuid_api);
    if (origem) return nomeFuncaoParaProvider(focusName, origem);
  }

  let emitente = row.emitentes_nfe;
  if (!row.emitente_id && focusName === "focus-nfe-emitir" && row.status === "rascunho") {
    // Rascunhos antigos podem ter a inscrição correta, mas não o vínculo fiscal.
    // Usa somente o emitente explicitamente cadastrado nessa inscrição (RLS ativo).
    const { data: inscricao, error: inscricaoError } = await supabase
      .from("inscricoes_produtor")
      .select("emitente_id")
      .eq("id", row.inscricao_produtor_id || "")
      .maybeSingle();
    if (inscricaoError) throw new Error("Não foi possível conferir o emitente da inscrição. Tente novamente.");
    if (!inscricao?.emitente_id) throw new Error("Esta inscrição não tem Emitente NF-e vinculado. Confira o cadastro da inscrição.");
    const { data: atualizado, error: updateError } = await supabase
      .from("notas_fiscais")
      .update({ emitente_id: inscricao.emitente_id })
      .eq("id", notaFiscalId)
      .eq("status", "rascunho")
      .is("emitente_id", null)
      .select("emitentes_nfe!notas_fiscais_emitente_id_fkey(api_provider)")
      .single();
    if (updateError || !atualizado) throw new Error("Não foi possível vincular o emitente. Recarregue a nota antes de emitir.");
    emitente = atualizado.emitentes_nfe;
  }
  if (!emitente) throw new Error("Nota fiscal sem Emitente NF-e vinculado. Confira a inscrição e salve o rascunho.");
  return nomeFuncaoParaProvider(focusName, emitente.api_provider);
}

async function resolverFuncaoPorEmitente(emitenteId: string, focusName: string): Promise<string> {
  const { data, error } = await supabase
    .from("emitentes_nfe")
    .select("api_provider")
    .eq("id", emitenteId)
    .maybeSingle();
  if (error || !data) throw new Error("Não foi possível conferir o provedor do emitente. Tente novamente.");
  return nomeFuncaoParaProvider(focusName, data.api_provider);
}

export function useFocusNfe() {
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [ibsCbsIssues, setIbsCbsIssues] = useState<IbsCbsItemIssue[]>([]);
  const queryClient = useQueryClient();

  const invalidateNfeRelatedQueries = () => {
    [
      "notas-fiscais",
      "notas-deposito-emitidas",
      "devolucoes-deposito",
      "compras-cereais",
      "saldos-deposito",
      "saldo-disponivel-produtor",
    ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
  };


  const emitirNfe = async (
    notaFiscalId: string,
    notaData: NotaFiscalData,
    itens: NotaFiscalItemData[]
  ): Promise<FocusNfeResult> => {
    setIsLoading(true);
    setStatus("validando");

    try {
      // Validação estrutural de IBS/CBS por item — abre painel visual se houver problemas
      const issuesIbsCbs = validarIbsCbsItens(itens);
      if (issuesIbsCbs.length > 0) {
        setIbsCbsIssues(issuesIbsCbs);
        toast.error("IBS/CBS incompletos", {
          description: `${issuesIbsCbs.length} item(ns) com campos faltantes. Veja o painel de validação.`,
        });
        return {
          success: false,
          error: "IBS/CBS incompletos",
          details: { issuesIbsCbs },
        };
      }

      // Validar dados
      const validationErrors = validateNotaForEmission(notaData, itens);
      if (validationErrors.length > 0) {
        toast.error("Erros de validação", {
          description: validationErrors.join("\n"),
          duration: 15000,
        });

        return {
          success: false,
          error: "Erros de validação",
          details: { errors: validationErrors },
        };
      }

      const fnEmitir = await resolverFuncaoPorNota(notaFiscalId, "focus-nfe-emitir");

      setStatus("mapeando");

      // Buscar numero e serie da nota fiscal do banco para garantir que estamos usando os valores corretos
      const { data: notaCompleta, error: notaError } = await supabase
        .from("notas_fiscais")
        .select("numero, serie, data_emissao")
        .eq("id", notaFiscalId)
        .single();

      if (notaError) {
        console.warn("Aviso: não foi possível buscar numero/serie da nota:", notaError.message);
      }

      // Buscar notas referenciadas vinculadas a esta NF-e (obrigatório para contranota de produtor)
      const { data: notasReferenciadas, error: refError } = await supabase
        .from("notas_fiscais_referenciadas")
        .select("*")
        .eq("nota_fiscal_id", notaFiscalId);

      if (refError) {
        console.warn("Aviso: não foi possível buscar notas referenciadas:", refError.message);
      }

      // Mapear notas referenciadas para o formato esperado
      const notasReferenciadasMapeadas: NotaReferenciadaData[] = (notasReferenciadas || []).map(nr => ({
        tipo: nr.tipo as 'nfe' | 'nfp',
        chave_nfe: nr.chave_nfe,
        nfp_uf: nr.nfp_uf,
        nfp_aamm: nr.nfp_aamm,
        nfp_cnpj: nr.nfp_cnpj,
        nfp_cpf: nr.nfp_cpf,
        nfp_ie: nr.nfp_ie,
        nfp_modelo: nr.nfp_modelo,
        nfp_serie: nr.nfp_serie,
        nfp_numero: nr.nfp_numero,
      }));

      console.log("Notas referenciadas encontradas:", notasReferenciadasMapeadas.length);

      const isContranotaProdutor = itens.some(
        (i) => (i.cfop ?? "").replace(/\D/g, "") === "1905"
      );

      if (isContranotaProdutor && notasReferenciadasMapeadas.length === 0) {
        setStatus("erro");
        toast.error("Nota referenciada obrigatória", {
          description:
            "Para contranota (CFOP 1905) é obrigatório informar uma Nota Fiscal referenciada para evitar a Rejeição 318.",
        });
        return {
          success: false,
          error: "Rejeição 318: falta nota referenciada",
        };
      }

      // Buscar observações tributárias dos produtos vinculados aos itens desta nota
      const { data: itensComProduto } = await supabase
        .from("notas_fiscais_itens")
        .select("produto:produtos(observacao_tributaria)")
        .eq("nota_fiscal_id", notaFiscalId);

      const observacoesTributarias = Array.from(
        new Set(
          (itensComProduto || [])
            .map((i: { produto: { observacao_tributaria: string | null } | null }) =>
              i.produto?.observacao_tributaria?.trim()
            )
            .filter((o): o is string => !!o)
        )
      );

      const infoComplementarFinal =
        [notaData.info_complementar?.trim(), ...observacoesTributarias]
          .filter((s): s is string => !!s)
          .join(" | ") || null;

      // Garantir que notaData tenha numero e serie do banco
      const notaDataComNumero: NotaFiscalData = {
        ...notaData,
        numero: notaCompleta?.numero ?? notaData.numero,
        serie: notaCompleta?.serie ?? notaData.serie,
        info_complementar: infoComplementarFinal,
      };

      console.log("Emitindo NFe com numero:", notaDataComNumero.numero, "serie:", notaDataComNumero.serie);
      if (observacoesTributarias.length > 0) {
        console.log("Observações tributárias dos produtos adicionadas:", observacoesTributarias);
      }

      // O formulário grava a data de emissão sem horário (00:00), o que faz a nota
      // "afundar" nas listagens ordenadas por data/hora de emissão. Ao emitir,
      // normalizamos para o instante real da autorização.
      try {
        const dataEmissaoAtual = notaCompleta?.data_emissao as string | null | undefined;
        const semHorario =
          !!dataEmissaoAtual &&
          (dataEmissaoAtual.length <= 10 || /T00:00:00(\.0+)?(Z|[+-]\d{2}:?\d{2})?$/.test(dataEmissaoAtual));
        if (!dataEmissaoAtual || semHorario) {
          await supabase
            .from("notas_fiscais")
            // Recua 2 minutos: o relógio do navegador pode estar adiantado em relação à SEFAZ
            .update({ data_emissao: new Date(Date.now() - 2 * 60 * 1000).toISOString() })
            .eq("id", notaFiscalId);
        }
      } catch (e) {
        console.warn("Não foi possível normalizar a data de emissão:", e);
      }

      // Mapear para formato Focus NFe (incluindo notas referenciadas)
      const focusNfeData = await mapNotaToFocusNfe(notaDataComNumero, itens, notasReferenciadasMapeadas);

      setStatus("enviando");


      // Enviar para edge function do provedor configurado no emitente
      const { data: rawData, error } = await supabase.functions.invoke(fnEmitir, {
        body: {
          notaFiscalId,
          notaData: focusNfeData,
        },
      });

      // Respostas HTTP != 2xx: a mensagem real fica no corpo (error.context)
      let data = rawData as (FocusNfeResult & Record<string, any>) | null;
      if (error) {
        const ctx = (error as { context?: Response }).context;
        try {
          if (ctx && typeof ctx.json === "function") data = await ctx.json();
        } catch { /* corpo não-JSON */ }
        if (!data || typeof data !== "object" || !("success" in data || "error" in data)) {
          // Último recurso: motivo gravado pelo backend na própria nota
          const { data: nota } = await supabase
            .from("notas_fiscais")
            .select("motivo_status")
            .eq("id", notaFiscalId)
            .maybeSingle();
          data = {
            success: false,
            error: (nota as { motivo_status?: string } | null)?.motivo_status ||
              "Falha de comunicação com o serviço de NF-e. Tente novamente em instantes.",
          };
        }
        data = { ...(data as Record<string, any>), success: false } as FocusNfeResult & Record<string, any>;
      }
      if (!data) throw new Error("Resposta vazia do serviço de NF-e");

      if (!data.success) {
        setStatus("erro");
        const detalhes = (data.details || {}) as Record<string, unknown>;
        const errosDetalhados = extrairErrosDetalhados(data);
        const mensagemSefaz =
          (detalhes.mensagem_sefaz as string) ||
          (detalhes.mensagem as string) ||
          (Array.isArray(detalhes.erros) ? (detalhes.erros as string[]).join("; ") : undefined) ||
          data.error;
        const codigoSefaz = (detalhes.status_sefaz as string) || undefined;
        // Quando a SEFAZ devolve apenas "erro de schema", os detalhes por campo
        // são o que realmente permite ao operador corrigir o cadastro.
        const resumoCampos = errosDetalhados
          .slice(0, 3)
          .map((e) => (e.campo ? `${e.campo}: ${e.mensagem}` : e.mensagem))
          .join("\n");
        toast.error("Erro ao emitir NF-e", {
          description: [traduzirRejeicaoSefaz(mensagemSefaz, codigoSefaz), resumoCampos]
            .filter(Boolean)
            .join("\n\n"),
          duration: 15000,
        });
        return data;
      }



      if (data.jaAutorizada) {
        setStatus("autorizada");
        // A nota já estava autorizada no provedor: recarrega a lista para que o
        // status gravado no banco apareça na tela (antes ficava como rascunho).
        invalidateNfeRelatedQueries();
        toast.info("Esta NF-e já está autorizada", {
          description: "Nenhum novo envio foi feito. Atualizando o status da nota.",
        });
        return data;
      }

      setStatus("processando");
      toast.success("NF-e enviada para processamento", {
        description: "Aguarde a autorização da SEFAZ",
      });

      return data;
    } catch (error) {
      setStatus("erro");
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Erro ao emitir NF-e", { description: message });
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const consultarNfe = async (
    ref: string,
    notaFiscalId?: string
  ): Promise<FocusNfeResult> => {
    setIsLoading(true);

    try {
      const fnConsultar = await resolverFuncaoPorNota(notaFiscalId, "focus-nfe-consultar");
      const { data, error } = await supabase.functions.invoke(fnConsultar, {
        body: { ref, notaFiscalId },
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data.success && data.data) {
        setStatus(data.data.status);
      }

      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Erro ao consultar NF-e", { description: message });
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const cancelarNfe = async (
    ref: string,
    notaFiscalId: string,
    justificativa: string
  ): Promise<FocusNfeResult> => {
    setIsLoading(true);

    try {
      // SEFAZ exige 15 caracteres úteis: espaços nas pontas não contam
      const justificativaLimpa = (justificativa || "").trim();
      if (justificativaLimpa.length < 15) {
        toast.error("Justificativa deve ter no mínimo 15 caracteres");
        return {
          success: false,
          error: "Justificativa deve ter no mínimo 15 caracteres",
        };
      }

      const fnCancelar = await resolverFuncaoPorNota(notaFiscalId, "focus-nfe-cancelar");
      const { data, error } = await supabase.functions.invoke(fnCancelar, {
        body: { ref, notaFiscalId, justificativa: justificativaLimpa },
      });


      // Quando a função responde com status != 2xx, a mensagem real fica no corpo
      let payload = data as { success?: boolean; error?: string } | null;
      if (error) {
        const ctx = (error as { context?: Response }).context;
        try {
          if (ctx && typeof ctx.json === "function") payload = await ctx.json();
        } catch { /* corpo não-JSON */ }
        if (!payload?.error) throw new Error(error.message);
      }

      if (payload?.success) {
        toast.success("NF-e cancelada com sucesso");
        setStatus("cancelada");
        invalidateNfeRelatedQueries();
      } else {
        const { titulo, descricao } = traduzirErroCancelamento(payload?.error);
        toast.error(titulo, { description: descricao, duration: 15000 });
        invalidateNfeRelatedQueries();
      }

      return { success: false, ...payload } as FocusNfeResult;
    } catch (error) {
      const { titulo, descricao } = traduzirErroCancelamento(
        error instanceof Error ? error.message : undefined
      );
      toast.error(titulo, { description: descricao, duration: 15000 });
      return { success: false, error: descricao };
    } finally {
      setIsLoading(false);
    }
  };

  const emitirCartaCorrecao = async (
    ref: string,
    notaFiscalId: string,
    correcao: string
  ): Promise<FocusNfeResult> => {
    setIsLoading(true);

    try {
      if (correcao.length < 15) {
        toast.error("Correção deve ter no mínimo 15 caracteres");
        return {
          success: false,
          error: "Correção deve ter no mínimo 15 caracteres",
        };
      }

      const fnCce = await resolverFuncaoPorNota(notaFiscalId, "focus-nfe-carta-correcao");
      const { data, error } = await supabase.functions.invoke(
        fnCce,
        {
          body: { ref, notaFiscalId, correcao },
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      if (data.success) {
        toast.success("Carta de correção emitida com sucesso");
      } else {
        toast.error("Erro ao emitir carta de correção", {
          description: data.error,
        });
      }

      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Erro ao emitir carta de correção", { description: message });
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Obtém o arquivo (DANFE/XML/eventos) como Blob, sem disparar download.
   * Usado no compartilhamento por WhatsApp e no pacote mensal do contador.
   */
  const obterArquivo = async (
    ref: string,
    tipo: "xml" | "danfe" | "xml_cancelamento" | "cce_pdf" | "cce_xml",
    notaFiscalId: string
  ): Promise<Blob> => {
    const fnDownload = await resolverFuncaoPorNota(notaFiscalId, "focus-nfe-download");
    const { data, error } = await supabase.functions.invoke(fnDownload, {
      body: { ref, tipo, notaFiscalId },
    });
    if (error) throw new Error(error.message);
    if (data && typeof data === "object" && !(data instanceof Blob) && "error" in data) {
      throw new Error(String((data as { error: unknown }).error));
    }
    if (data instanceof Blob) return data;
    return new Blob([data], {
      type: tipo === "danfe" || tipo === "cce_pdf" ? "application/pdf" : "application/xml",
    });
  };

  const downloadArquivo = async (
    ref: string,
    tipo: "xml" | "danfe" | "xml_cancelamento" | "cce_pdf" | "cce_xml",
    notaFiscalId: string
  ): Promise<void> => {
    setIsLoading(true);

    try {
      const fnDownload = await resolverFuncaoPorNota(notaFiscalId, "focus-nfe-download");
      const { data, error } = await supabase.functions.invoke(fnDownload, {
        body: { ref, tipo, notaFiscalId },
      });

      if (error) {
        throw new Error(error.message);
      }

      // Se retornou erro no JSON
      if (data && typeof data === "object" && "error" in data) {
        throw new Error(data.error as string);
      }

      // Criar blob
      const blob = new Blob([data], {
        type: tipo === "danfe" || tipo === "cce_pdf" ? "application/pdf" : "application/xml",
      });

      const url = window.URL.createObjectURL(blob);

      // Download direto de todos os arquivos (evita bloqueio de pop-up)
      const a = document.createElement("a");
      a.href = url;
      
      if (tipo === "danfe") {
        a.download = `danfe_${ref}.pdf`;
      } else if (tipo === "xml_cancelamento") {
        a.download = `nfe_cancelamento_${ref}.xml`;
      } else if (tipo === "cce_pdf") {
        a.download = `cce_${ref}.pdf`;
      } else if (tipo === "cce_xml") {
        a.download = `cce_${ref}.xml`;
      } else {
        a.download = `nfe_${ref}.xml`;
      }

      
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      const tipoMsg = tipo === "danfe" ? "DANFE" : tipo === "cce_pdf" ? "PDF da CC-e" : tipo === "cce_xml" ? "XML da CC-e" : "XML";
      toast.success(`Download do ${tipoMsg} iniciado`);

      // Revogar URL após um delay para permitir download
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 3000);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Erro ao baixar arquivo", { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Envia DANFE/XML automaticamente após autorização, se o emitente tiver a opção ligada.
   * Destinatário + cópias opcionais para emitente e contador. Falhas apenas avisam.
   */
  const enviarEmailAutomatico = async (notaFiscalId: string): Promise<void> => {
    try {
      const { data: nota } = await supabase
        .from("notas_fiscais")
        .select("dest_email, emitente_id")
        .eq("id", notaFiscalId)
        .maybeSingle();
      if (!nota?.emitente_id) return;
      const { data: emit } = await supabase
        .from("emitentes_nfe")
        .select("email_auto_envio, email_auto_copia_emitente, email_auto_copia_contador, email_emitente, email_contador")
        .eq("id", nota.emitente_id)
        .maybeSingle();
      const e = emit as unknown as Record<string, unknown> | null;
      if (!e?.email_auto_envio) return;

      const lista: string[] = [];
      const add = (v: unknown) => {
        if (typeof v !== "string") return;
        v.split(/[;,\s]+/).map((s) => s.trim().toLowerCase())
          .filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s))
          .forEach((s) => { if (!lista.includes(s)) lista.push(s); });
      };
      add(nota.dest_email);
      if (e.email_auto_copia_emitente !== false) add(e.email_emitente);
      if (e.email_auto_copia_contador !== false) add(e.email_contador);
      if (lista.length === 0) {
        toast.info("E-mail automático não enviado", { description: "Nenhum e-mail de destinatário, emitente ou contador cadastrado." });
        return;
      }
      await enviarEmail(notaFiscalId, lista.slice(0, 10));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      toast.error("Falha no envio automático do e-mail", { description: message });
    }
  };

  // Polling para acompanhar status (até ~5 min: 60 tentativas × 5s)
  const pollStatus = async (
    ref: string,
    notaFiscalId: string,
    maxAttempts = 60,
    intervalMs = 5000
  ): Promise<FocusNfeResult> => {
    let attempts = 0;

    const poll = async (): Promise<FocusNfeResult> => {
      attempts++;
      const result = await consultarNfe(ref, notaFiscalId);

      if (!result.success) {
        // Falha de rede/consulta: antes de acusar erro, confere o status já gravado no banco
        // (provedores síncronos como a ACBr podem já ter autorizado a nota).
        const { data: local } = await supabase
          .from("notas_fiscais")
          .select("status, chave_acesso, motivo_status")
          .eq("id", notaFiscalId)
          .maybeSingle();
        const st = String(local?.status ?? "");
        if (st === "autorizada" || st === "autorizado") {
          invalidateNfeRelatedQueries();
          toast.success("NF-e autorizada pela SEFAZ!");
          void enviarEmailAutomatico(notaFiscalId);
          return {
            success: true,
            data: { status: "autorizado", chave_nfe: local?.chave_acesso, protocolo: local?.chave_acesso ? undefined : undefined },
          } as FocusNfeResult;
        }
        if (attempts < Math.min(maxAttempts, 5)) {
          await new Promise((resolve) => setTimeout(resolve, intervalMs));
          return poll();
        }
        return result;
      }

      const currentStatus = (result.data as Record<string, unknown>)?.status as string;

      // Sempre invalida cache para a lista/tela refletir o status já persistido no banco
      invalidateNfeRelatedQueries();

      // Status finais (incluindo erro_autorizacao)
      if (["autorizado", "autorizada", "cancelado", "cancelada", "rejeitado", "rejeitada", "erro_autorizacao"].includes(currentStatus)) {
        if (currentStatus === "autorizado" || currentStatus === "autorizada") {
          toast.success("NF-e autorizada pela SEFAZ!");
          // Envio automático da DANFE/XML conforme configuração do emitente (não bloqueia o fluxo)
          void enviarEmailAutomatico(notaFiscalId);
        } else if (currentStatus === "rejeitado" || currentStatus === "rejeitada" || currentStatus === "erro_autorizacao") {
          const motivo = (result.data as Record<string, unknown>)?.mensagem_sefaz as string || 
                         (result.data as Record<string, unknown>)?.motivo_status as string;
          toast.error("NF-e rejeitada pela SEFAZ", { description: motivo });
        }
        return result;
      }

      // Continuar polling se ainda está processando
      if (attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
        return poll();
      }

      // Timeout: informa que segue processando na SEFAZ
      toast.info("Autorização em processamento na SEFAZ", {
        description: "Feche este diálogo e use o botão 'Consultar' na lista para atualizar o status.",
      });
      return result;
    };

    return poll();
  };


  const enviarEmail = async (
    notaFiscalId: string,
    emails: string[]
  ): Promise<FocusNfeResult> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("focus-nfe-enviar-email", {
        body: { notaFiscalId, emails },
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data?.success) {
        toast.success("Email enviado", {
          description: `DANFE e XML enviados para ${(data.emails ?? emails).length} destinatário(s)`,
        });
      } else {
        toast.error("Erro ao enviar email", { description: data?.error });
      }

      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Erro ao enviar email", { description: message });
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  const inutilizarNumeracao = async (params: {
    emitenteId: string;
    serie: number | string;
    numeroInicial: number | string;
    numeroFinal: number | string;
    justificativa: string;
  }): Promise<FocusNfeResult> => {
    setIsLoading(true);
    try {
      if (params.justificativa.length < 15) {
        toast.error("Justificativa deve ter no mínimo 15 caracteres");
        return { success: false, error: "Justificativa deve ter no mínimo 15 caracteres" };
      }
      const fnInutilizar = await resolverFuncaoPorEmitente(params.emitenteId, "focus-nfe-inutilizar");
      const { data, error } = await supabase.functions.invoke(fnInutilizar, {
        body: params,
      });
      if (error) throw new Error(error.message);
      if (data?.success) {
        toast.success("Numeração inutilizada com sucesso");
        invalidateNfeRelatedQueries();
      } else {
        toast.error("Erro ao inutilizar numeração", { description: data?.error });
      }
      return data;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      toast.error("Erro ao inutilizar numeração", { description: message });
      return { success: false, error: message };
    } finally {
      setIsLoading(false);
    }
  };

  return {
    isLoading,
    status,
    ibsCbsIssues,
    clearIbsCbsIssues: () => setIbsCbsIssues([]),
    emitirNfe,
    consultarNfe,
    cancelarNfe,
    emitirCartaCorrecao,
    downloadArquivo,
    obterArquivo,
    pollStatus,
    enviarEmail,
    inutilizarNumeracao,
  };
}

/**
 * Converte erros técnicos/SEFAZ do cancelamento em mensagens claras ao usuário.
 */
export function traduzirErroCancelamento(raw?: string | null): { titulo: string; descricao: string } {
  const msg = (raw || "").trim();
  const m = msg.toLowerCase();
  const titulo = "Não foi possível cancelar a NF-e";

  if (m.includes("confirmado o recebimento") || m.includes("confirmacao da operacao") || m.includes("confirmação da operação")) {
    return { titulo, descricao: "O destinatário já confirmou o recebimento desta nota na SEFAZ, por isso ela não pode mais ser cancelada. Solicite ao destinatário uma NF-e de devolução referenciando esta nota." };
  }
  if (m.includes("prazo") || m.includes("fora do prazo") || m.includes("excedido")) {
    return { titulo, descricao: "O prazo legal para cancelamento desta nota já terminou. Será necessário emitir uma NF-e de devolução/estorno." };
  }
  if (m.includes("ja cancelad") || m.includes("já cancelad") || m.includes("duplicidade de evento")) {
    return { titulo: "NF-e já cancelada", descricao: "Esta nota já consta como cancelada na SEFAZ. Use \"Consultar\" para atualizar o status." };
  }
  if (m.includes("token")) {
    return { titulo, descricao: "As credenciais de emissão deste emitente estão inválidas ou ausentes. Verifique o cadastro do Emitente de NF-e." };
  }
  if (m.includes("justificativa")) {
    return { titulo, descricao: msg };
  }
  if (!msg || m.includes("non-2xx") || m.includes("failed to fetch") || m.includes("network")) {
    return { titulo, descricao: "Falha de comunicação com o serviço de NF-e. Verifique sua conexão e tente novamente em alguns instantes." };
  }
  return { titulo, descricao: `Retorno da SEFAZ: ${msg.replace(/^rejeicao:\s*/i, "")}` };
}
