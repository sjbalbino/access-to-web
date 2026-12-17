/**
 * Calculadora de impostos para NF-e
 * Cálculo básico baseado em CRT, CFOP e alíquotas do emitente
 */

import { cstIbsCbsTemTributacao, cstIsTemTributacao } from "./cstReformaTributaria";

export interface TaxCalculatorInput {
  // Valor base
  valorTotal: number;
  
  // Emitente
  crt: number | null; // 1=Simples Nacional, 2=Simples excesso, 3=Regime Normal
  aliqIcmsPadrao: number | null;
  aliqPisPadrao: number | null;
  aliqCofinsPadrao: number | null;
  aliqIbsPadrao: number | null;
  aliqCbsPadrao: number | null;
  aliqIsPadrao: number | null;
  cstPisPadraoEmitente: string | null;
  cstCofinsPadraoEmitente: string | null;
  cstIbsPadraoEmitente: string | null;
  cstCbsPadraoEmitente: string | null;
  ufEmitente: string;
  
  // CFOP
  cfopCodigo: string;
  incidenciaIcms: boolean;
  incidenciaPisCofins: boolean;
  incidenciaIbsCbs: boolean;
  cstIcmsPadrao: string | null;
  cstPisPadrao: string | null;
  cstCofinsPadrao: string | null;
  cstIbsPadrao: string | null;
  cstCbsPadrao: string | null;
  cstIsPadrao: string | null;
  
  // Produto (opcional - CST do cadastro do produto)
  produtoCstIcms: string | null;
  produtoCstPis: string | null;
  produtoCstCofins: string | null;
  produtoCstIbs: string | null;
  produtoCstCbs: string | null;
  produtoCstIs: string | null;
  produtoAliqIbs: number | null;
  produtoAliqCbs: number | null;
  produtoCclassTribIbs: string | null;
  produtoCclassTribCbs: string | null;
  
  // Destinatário
  ufDestinatario: string;
  origemProduto: number; // 0=Nacional, 1-8=Importado
}

export interface TaxCalculatorOutput {
  // ICMS
  cstIcms: string;
  aliqIcms: number;
  baseIcms: number;
  valorIcms: number;
  
  // PIS
  cstPis: string;
  aliqPis: number;
  basePis: number;
  valorPis: number;
  
  // COFINS
  cstCofins: string;
  aliqCofins: number;
  baseCofins: number;
  valorCofins: number;
  
  // IBS
  cstIbs: string;
  aliqIbs: number;
  baseIbs: number;
  valorIbs: number;
  
  // CBS
  cstCbs: string;
  aliqCbs: number;
  baseCbs: number;
  valorCbs: number;
  
  // IS
  cstIs: string;
  aliqIs: number;
  baseIs: number;
  valorIs: number;

  // Classificação Tributária (cClassTrib - NT 2025.002)
  cclassTribIbs: string | null;
  cclassTribCbs: string | null;

  // Origem do produto
  origem: number;
}

// UFs do Sul/Sudeste (exceto ES)
const UFS_SUL_SUDESTE = ["SP", "RJ", "MG", "PR", "SC", "RS"];
// UFs do Norte/Nordeste/Centro-Oeste + ES
const UFS_OUTROS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "PA", "PB", "PE", "PI", "RN", "RO", "RR", "SE", "TO"];

/**
 * Retorna a alíquota de ICMS interestadual
 */
export function getAliquotaInterestadual(ufOrigem: string, ufDestino: string, origemProduto: number): number {
  // Mesmo estado = alíquota interna (retorna 0 para indicar que deve usar a do emitente)
  if (ufOrigem === ufDestino) {
    return 0;
  }
  
  // Produto importado (origem 1, 2, 3, 8) = 4%
  if ([1, 2, 3, 8].includes(origemProduto)) {
    return 4;
  }
  
  const origemSulSudeste = UFS_SUL_SUDESTE.includes(ufOrigem);
  const destinoSulSudeste = UFS_SUL_SUDESTE.includes(ufDestino);
  
  // Sul/Sudeste → Norte/Nordeste/Centro-Oeste/ES = 7%
  if (origemSulSudeste && !destinoSulSudeste) {
    return 7;
  }
  
  // Norte/Nordeste/Centro-Oeste/ES → Sul/Sudeste = 12%
  // Sul/Sudeste → Sul/Sudeste = 12%
  // Norte/Nordeste/Centro-Oeste → Norte/Nordeste/Centro-Oeste = 12%
  return 12;
}

/**
 * Verifica se o CST indica que há tributação de ICMS
 */
function cstIcmsTemTributacao(cst: string): boolean {
  // CSTs que indicam tributação normal (Regime Normal e Simples Nacional)
  const cstsTributados = ["00", "10", "20", "70", "90", "101", "102", "201", "202", "900"];
  return cstsTributados.includes(cst);
}


/**
 * Verifica se o CST indica que há tributação de PIS/COFINS
 */
function cstPisCofinsTemTributacao(cst: string): boolean {
  // CSTs que indicam tributação (01, 02, 05)
  const cstsTributados = ["01", "02", "05"];
  return cstsTributados.includes(cst);
}

function resolveAliquotaTributada(...aliquotas: Array<number | null | undefined>): number {
  const aliquota = aliquotas.find((valor) => valor !== null && valor !== undefined && valor > 0);
  return aliquota ?? 0;
}

function resolveCclassTrib(cst: string, cclassTrib: string | null | undefined): string | null {
  if (!cstIbsCbsTemTributacao(cst) || !cclassTrib) return null;
  return cclassTrib.startsWith(cst) ? cclassTrib : null;
}

/**
 * Deriva o CST (3 dígitos) a partir do cClassTrib (6 dígitos).
 * Ex.: "200036" → "200". Usado quando o produto tem a classificação
 * tributária cadastrada mas o CST ficou em branco.
 */
function cstDeCclassTrib(cclassTrib: string | null | undefined): string | null {
  if (!cclassTrib) return null;
  const limpo = cclassTrib.replace(/\D/g, "");
  if (limpo.length < 3) return null;
  return limpo.slice(0, 3);
}

/**
 * Verifica se o CFOP é interestadual (começa com 6)
 */
function isInterestadual(cfop: string): boolean {
  return cfop.startsWith("6");
}

/**
 * Calcula os impostos automaticamente
 */
export function calculateTaxes(input: TaxCalculatorInput): TaxCalculatorOutput {
  const resultado: TaxCalculatorOutput = {
    cstIcms: "00",
    aliqIcms: 0,
    baseIcms: 0,
    valorIcms: 0,
    cstPis: "08",
    aliqPis: 0,
    basePis: 0,
    valorPis: 0,
    cstCofins: "08",
    aliqCofins: 0,
    baseCofins: 0,
    valorCofins: 0,
    cstIbs: "000",
    aliqIbs: 0,
    baseIbs: 0,
    valorIbs: 0,
    cstCbs: "000",
    aliqCbs: 0,
    baseCbs: 0,
    valorCbs: 0,
    cstIs: "000",
    aliqIs: 0,
    baseIs: 0,
    valorIs: 0,
    cclassTribIbs: null,
    cclassTribCbs: null,
    origem: input.origemProduto || 0,
  };
  
  // ========== ICMS ==========
  // Prioridade: Produto → CFOP → padrão por CRT
  // O CST do produto reflete o regime fiscal do item (ex.: 51 diferimento para grãos)
  // e deve prevalecer sobre o CST padrão do CFOP.
  if (input.produtoCstIcms) {
    resultado.cstIcms = input.produtoCstIcms;
  } else if (input.cstIcmsPadrao) {
    resultado.cstIcms = input.cstIcmsPadrao;
  } else {
    if (input.crt === 1 || input.crt === 2) {
      resultado.cstIcms = "102";
    } else {
      resultado.cstIcms = "00";
    }
  }

  // Calcula ICMS apenas se o CST indicar tributação. Em CSTs de não tributação
  // (40, 41, 50, 51, 60, etc.) base/alíquota/valor permanecem zerados.
  if (cstIcmsTemTributacao(resultado.cstIcms)) {
    resultado.baseIcms = input.valorTotal;

    if (isInterestadual(input.cfopCodigo)) {
      const aliqInterestadual = getAliquotaInterestadual(
        input.ufEmitente,
        input.ufDestinatario,
        input.origemProduto
      );
      resultado.aliqIcms = aliqInterestadual > 0 ? aliqInterestadual : (input.aliqIcmsPadrao || 18);
    } else {
      resultado.aliqIcms = input.aliqIcmsPadrao || 18;
    }

    resultado.valorIcms = Number(((resultado.baseIcms * resultado.aliqIcms) / 100).toFixed(2));
  }

  
  // ========== PIS ==========
  // Prioridade: Emitente → CFOP → Produto (regime tributário do emitente prevalece)
  if (input.cstPisPadraoEmitente) {
    resultado.cstPis = input.cstPisPadraoEmitente;
  } else if (input.cstPisPadrao) {
    resultado.cstPis = input.cstPisPadrao;
  } else if (input.produtoCstPis) {
    resultado.cstPis = input.produtoCstPis;
  } else {
    resultado.cstPis = "08"; // Sem incidência (produtor rural PF)
  }
  
  // Calcula PIS se houver incidência
  if (input.incidenciaPisCofins && cstPisCofinsTemTributacao(resultado.cstPis)) {
    resultado.basePis = input.valorTotal;
    resultado.aliqPis = input.aliqPisPadrao || 1.65;
    resultado.valorPis = Number(((resultado.basePis * resultado.aliqPis) / 100).toFixed(2));
  }
  
  // ========== COFINS ==========
  // Prioridade: Emitente → CFOP → Produto
  if (input.cstCofinsPadraoEmitente) {
    resultado.cstCofins = input.cstCofinsPadraoEmitente;
  } else if (input.cstCofinsPadrao) {
    resultado.cstCofins = input.cstCofinsPadrao;
  } else if (input.produtoCstCofins) {
    resultado.cstCofins = input.produtoCstCofins;
  } else {
    resultado.cstCofins = "08"; // Sem incidência (produtor rural PF)
  }
  
  // Calcula COFINS se houver incidência
  if (input.incidenciaPisCofins && cstPisCofinsTemTributacao(resultado.cstCofins)) {
    resultado.baseCofins = input.valorTotal;
    resultado.aliqCofins = input.aliqCofinsPadrao || 7.6;
    resultado.valorCofins = Number(((resultado.baseCofins * resultado.aliqCofins) / 100).toFixed(2));
  }
  
  // ========== IBS/CBS/IS (Reforma Tributária) ==========
  // CST e cClassTrib não devem depender do flag histórico do CFOP, pois esse cadastro
  // pode estar desativado em operações antigas/importadas mesmo com CST/cClass válidos.
  //
  // Prioridade: Produto → Emitente → CFOP.
  // O cadastro do PRODUTO é a classificação fiscal específica do item (ex.: gado
  // "VACAS ACIMA DE 36 MESES" com CST 200 / cClassTrib 200036). Antes o padrão do
  // emitente ("000") vencia e o IBS/CBS do produto nunca chegava ao item da nota.
  const cstIbsProduto = input.produtoCstIbs || cstDeCclassTrib(input.produtoCclassTribIbs);
  resultado.cstIbs = cstIbsProduto || input.cstIbsPadraoEmitente || input.cstIbsPadrao || "000";
  resultado.cclassTribIbs = resolveCclassTrib(resultado.cstIbs, input.produtoCclassTribIbs);
  if (cstIbsCbsTemTributacao(resultado.cstIbs)) {
    resultado.baseIbs = input.valorTotal;
    resultado.aliqIbs = resolveAliquotaTributada(input.produtoAliqIbs, input.aliqIbsPadrao);
    resultado.valorIbs = Number(((resultado.baseIbs * resultado.aliqIbs) / 100).toFixed(2));
  }

  // CBS - prioridade: Produto → Emitente → CFOP
  const cstCbsProduto = input.produtoCstCbs || cstDeCclassTrib(input.produtoCclassTribCbs);
  resultado.cstCbs = cstCbsProduto || input.cstCbsPadraoEmitente || input.cstCbsPadrao || "000";
  resultado.cclassTribCbs = resolveCclassTrib(resultado.cstCbs, input.produtoCclassTribCbs);
  if (cstIbsCbsTemTributacao(resultado.cstCbs)) {
    resultado.baseCbs = input.valorTotal;
    resultado.aliqCbs = resolveAliquotaTributada(input.produtoAliqCbs, input.aliqCbsPadrao);
    resultado.valorCbs = Number(((resultado.baseCbs * resultado.aliqCbs) / 100).toFixed(2));
  }

  // IS permanece condicionado à incidência de Reforma Tributária do CFOP.
  if (input.incidenciaIbsCbs) {
    resultado.cstIs = input.produtoCstIs || input.cstIsPadrao || "000";
    if (cstIsTemTributacao(resultado.cstIs) && input.aliqIsPadrao && input.aliqIsPadrao > 0) {
      resultado.baseIs = input.valorTotal;
      resultado.aliqIs = input.aliqIsPadrao;
      resultado.valorIs = Number(((resultado.baseIs * resultado.aliqIs) / 100).toFixed(2));
    }
  }
  
  return resultado;
}

/**
 * Função auxiliar para formatar CST com zeros à esquerda
 */
export function formatCst(cst: string | null | undefined, digits: number = 2): string {
  if (!cst) return "";
  return cst.padStart(digits, "0");
}
