// Converte o payload fiscal "plano" do Sisagro (formato Focus NFe) na árvore
// infNFe exigida pela ACBr API Nuvem (Nfe.DTO.TNfePedidoEmissao).
// deno-lint-ignore-file no-explicit-any
import { dataHoraEmissaoSegura } from "./nfe-datas.ts";

type Admin = any;
type Rec = Record<string, any>;

const UF_CODIGO: Record<string, number> = {
  RO: 11, AC: 12, AM: 13, RR: 14, PA: 15, AP: 16, TO: 17, MA: 21, PI: 22, CE: 23, RN: 24,
  PB: 25, PE: 26, AL: 27, SE: 28, BA: 29, MG: 31, ES: 32, RJ: 33, SP: 35, PR: 41, SC: 42,
  RS: 43, MS: 50, MT: 51, GO: 52, DF: 53,
};

const dig = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const num = (v: unknown, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const r2 = (v: number) => Number(v.toFixed(2));
/** Valor monetário: sempre 2 casas (schema SEFAZ TDec_1302). */
const m = (v: unknown, d = 0) => r2(num(v, d));
// O schema da NF-e só aceita caracteres Latin-1 (espaço até ÿ), sem quebras de
// linha nem espaços nas pontas. Convertemos travessões, aspas tipográficas etc.
const textoSefaz = (s: string): string =>
  s
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/[\u2022\u00B7]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[^\x20-\xFF]/g, "")
    .trim();
const clean = <T>(obj: T): T => {
  if (typeof obj === "string") return textoSefaz(obj) as unknown as T;
  if (Array.isArray(obj)) return obj.map(clean).filter((v) => v !== undefined) as unknown as T;
  if (obj && typeof obj === "object") {
    const out: Rec = {};
    for (const [k, v] of Object.entries(obj as Rec)) {
      if (v === undefined || v === null || v === "") continue;
      const c = clean(v);
      if (c && typeof c === "object" && !Array.isArray(c) && Object.keys(c).length === 0) continue;
      out[k] = c;
    }
    return out as T;
  }
  return obj;
};

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase();

async function resolverCodigoMunicipio(admin: Admin, nome: unknown, uf: unknown): Promise<string | undefined> {
  const n = String(nome ?? "").trim();
  const u = String(uf ?? "").trim().toUpperCase();
  if (/^\d{7}$/.test(n)) return n;
  if (!n || !u) return undefined;
  const { data } = await admin.from("ibge_municipios").select("codigo_ibge, nome").eq("uf", u);
  const alvo = normalizar(n);
  const achado = (data ?? []).find((m: Rec) => normalizar(String(m.nome)) === alvo);
  return achado?.codigo_ibge ? String(achado.codigo_ibge) : undefined;
}

function grupoIcms(it: Rec, crt: number): Rec {
  const orig = num(it.icms_origem, 0);
  const cst = dig(it.icms_situacao_tributaria);
  if (crt === 1 || crt === 4 || cst.length === 3) {
    const csosn = cst || "102";
    if (csosn === "101") return { ICMSSN101: { orig, CSOSN: csosn, pCredSN: 0, vCredICMSSN: 0 } };
    if (csosn === "900") return { ICMSSN900: { orig, CSOSN: csosn } };
    return { ICMSSN102: { orig, CSOSN: csosn } };
  }
  const c = cst.padStart(2, "0");
  const vBC = m(it.icms_base_calculo), pICMS = num(it.icms_aliquota), vICMS = m(it.icms_valor);
  const modBC = num(it.icms_modalidade_base_calculo, 3);
  if (c === "00") return { ICMS00: { orig, CST: c, modBC, vBC, pICMS, vICMS } };
  if (c === "20") return { ICMS20: { orig, CST: c, modBC, pRedBC: num(it.icms_reducao_base_calculo), vBC, pICMS, vICMS } };
  if (["40", "41", "50"].includes(c)) return { ICMS40: { orig, CST: c } };
  if (c === "51") return { ICMS51: { orig, CST: c, modBC, vBC, pICMS, vICMS } };
  if (c === "60") return { ICMS60: { orig, CST: c } };
  return { ICMS90: { orig, CST: "90", modBC, vBC, pICMS, vICMS } };
}

/** Soma um campo (ex.: vBC) dentro do grupo de imposto (ICMS/PIS/COFINS) já montado em cada item. */
function somaGrupo(det: Array<{ imposto: Record<string, unknown> }>, imposto: string, campo: string): number {
  const total = det.reduce((t, d) => {
    const grupo = d.imposto?.[imposto] as Record<string, Record<string, unknown>> | undefined;
    if (!grupo) return t;
    const sub = Object.values(grupo)[0];
    const v = Number(sub?.[campo]);
    return Number.isFinite(v) ? t + v : t;
  }, 0);
  return Number(total.toFixed(2));
}

function grupoPisCofins(it: Rec, tipo: "pis" | "cofins"): Rec {
  const P = tipo === "pis" ? "PIS" : "COFINS";
  const cst = dig(it[`${tipo}_situacao_tributaria`]).padStart(2, "0") || "07";
  const vBC = m(it[`${tipo}_base_calculo`]);
  const aliq = num(it[`${tipo}_aliquota`]);
  const valor = m(it[`${tipo}_valor`]);
  if (["01", "02"].includes(cst)) return { [`${P}Aliq`]: { CST: cst, vBC, [`p${P}`]: aliq, [`v${P}`]: valor } };
  if (["04", "05", "06", "07", "08", "09"].includes(cst)) return { [`${P}NT`]: { CST: cst } };
  return { [`${P}Outr`]: { CST: cst, vBC, [`p${P}`]: aliq, [`v${P}`]: valor } };
}

/**
 * CSTs de IBS/CBS que exigem o grupo de redução (gRed/pRedAliq).
 * Sem ele a SEFAZ rejeita com 1033 ("Não informado o grupo de redução de alíquota").
 * Mantido em sincronia com src/lib/focusNfeMapper.ts.
 */
/** CSTs de IBS/CBS com diferimento: exigem o grupo gDif (Rejeição 1030). */
const CSTS_IBS_CBS_COM_DIFERIMENTO = ["510", "515"];

const CSTS_IBS_CBS_COM_REDUCAO = ["200", "210", "220", "221", "222", "510", "515"];

function percentualReducaoPadrao(classTrib: string, cst: string): number | undefined {
  if (classTrib === "200014") return 100;
  if (["200036", "200038", "515001", "515002", "515003"].includes(classTrib)) return 60;
  return CSTS_IBS_CBS_COM_REDUCAO.includes(cst) ? 60 : undefined;
}

function grupoIbsCbs(it: Rec): Rec | undefined {
  if (!it.ibs_cbs_situacao_tributaria) return undefined;
  const cst = dig(it.ibs_cbs_situacao_tributaria).padStart(3, "0");
  const classTrib = dig(it.ibs_cbs_classificacao_tributaria).padStart(6, "0");
  const vIBSUF = m(it.ibs_uf_valor), vIBSMun = m(it.ibs_mun_valor);
  const pIBSUF = num(it.ibs_uf_aliquota), pIBSMun = num(it.ibs_mun_aliquota), pCBS = num(it.cbs_aliquota);

  // Percentual de redução: usa o enviado pelo frontend; senão, tabela/CST.
  const informado = [it.ibs_uf_percentual_reducao_aliquota, it.cbs_percentual_reducao_aliquota]
    .map((v) => (v === null || v === undefined || v === "" ? NaN : Number(v)))
    .find((v) => Number.isFinite(v));
  const pRed = informado ?? percentualReducaoPadrao(classTrib, cst);
  const exige = CSTS_IBS_CBS_COM_REDUCAO.includes(cst);
  const red = pRed !== undefined ? pRed : exige ? 0 : undefined;

  // Ordem do schema: pAliq → gDif → gDevTrib → gRed → vTributo
  const gRed = (aliq: number) =>
    red === undefined ? undefined : { pRedAliq: red, pAliqEfet: Number((aliq * (1 - red / 100)).toFixed(4)) };

  // CST 510/515 = diferimento: a SEFAZ exige o grupo gDif (Rejeição 1030).
  // Com diferimento total (padrão 100%) o valor do tributo vai para vDif e o devido fica 0.
  const temDif = CSTS_IBS_CBS_COM_DIFERIMENTO.includes(cst);
  const pDifInf = Number(it.ibs_cbs_percentual_diferimento);
  const pDif = temDif ? (Number.isFinite(pDifInf) && pDifInf > 0 ? pDifInf : 100) : 0;
  // No diferimento, o tributo é recalculado pela alíquota efetiva (após redução)
  // para que vDif + vTributo batam com vBC × pAliqEfet (validação SEFAZ).
  const vBCNum = num(it.ibs_cbs_base_calculo);
  const efetivo = (aliq: number, valor: number) =>
    temDif ? r2(vBCNum * (red !== undefined ? aliq * (1 - red / 100) : aliq) / 100) : valor;
  const vIBSUFb = efetivo(pIBSUF, vIBSUF), vIBSMunb = efetivo(pIBSMun, vIBSMun);
  const vCBSBruto = efetivo(pCBS, m(it.cbs_valor));
  const dif = (valor: number) => (temDif ? r2(valor * pDif / 100) : 0);
  const gDif = (valor: number) => (temDif ? { pDif, vDif: dif(valor) } : undefined);
  const devido = (valor: number) => r2(valor - dif(valor));

  return {
    CST: cst,
    cClassTrib: classTrib,
    gIBSCBS: {
      vBC: m(it.ibs_cbs_base_calculo),
      gIBSUF: { pIBSUF, gDif: gDif(vIBSUFb), gRed: gRed(pIBSUF), vIBSUF: devido(vIBSUFb) },
      gIBSMun: { pIBSMun, gDif: gDif(vIBSMunb), gRed: gRed(pIBSMun), vIBSMun: devido(vIBSMunb) },
      vIBS: r2(devido(vIBSUFb) + devido(vIBSMunb)),
      gCBS: { pCBS, gDif: gDif(vCBSBruto), gRed: gRed(pCBS), vCBS: devido(vCBSBruto) },
    },
  };
}

function endereco(prefixo: string, n: Rec, cMun: string | undefined): Rec {
  return {
    xLgr: n[`logradouro_${prefixo}`] || "NAO INFORMADO",
    nro: n[`numero_${prefixo}`] || "S/N",
    xCpl: n[`complemento_${prefixo}`],
    xBairro: n[`bairro_${prefixo}`] || "NAO INFORMADO",
    cMun: cMun ? Number(cMun) : undefined,
    xMun: n[`municipio_${prefixo}`],
    UF: n[`uf_${prefixo}`],
    CEP: dig(n[`cep_${prefixo}`]) || undefined,
    cPais: 1058,
    xPais: "BRASIL",
    fone: dig(n[`telefone_${prefixo}`]) || undefined,
  };
}

export async function montarPayloadAcbr(
  admin: Admin,
  n: Rec,
  ambiente: number | null | undefined,
  referencia: string,
): Promise<Rec> {
  const ufEmit = String(n.uf_emitente ?? "").toUpperCase();
  const ufDest = String(n.uf_destinatario ?? "").toUpperCase();
  const cUF = UF_CODIGO[ufEmit];
  if (!cUF) throw new Error(`UF do emitente inválida ou não informada (${ufEmit || "vazia"}).`);

  const [cMunEmit, cMunDest] = await Promise.all([
    resolverCodigoMunicipio(admin, n.municipio_emitente, ufEmit),
    resolverCodigoMunicipio(admin, n.municipio_destinatario, ufDest),
  ]);
  if (!cMunEmit) throw new Error(`Código IBGE do município do emitente não encontrado (${n.municipio_emitente}/${ufEmit}).`);
  if (!cMunDest && ufDest !== "EX") throw new Error(`Código IBGE do município do destinatário não encontrado (${n.municipio_destinatario}/${ufDest}).`);

  const crt = num(n.regime_tributario_emitente, 3);
  const items: Rec[] = Array.isArray(n.items) ? n.items : [];
  if (items.length === 0) throw new Error("A nota não possui itens.");

  const det = items.map((it, i) => {
    const qCom = num(it.quantidade_comercial ?? it.quantidade);
    const vUnCom = num(it.valor_unitario_comercial ?? it.valor_unitario);
    const vProd = r2(num(it.valor_bruto, qCom * vUnCom));
    const ipi = it.ipi_situacao_tributaria
      ? {
        cEnq: it.ipi_codigo_enquadramento || "999",
        ...(["00", "49", "50", "99"].includes(dig(it.ipi_situacao_tributaria).padStart(2, "0"))
          ? { IPITrib: { CST: dig(it.ipi_situacao_tributaria).padStart(2, "0"), vBC: m(it.ipi_base_calculo), pIPI: num(it.ipi_aliquota), vIPI: m(it.ipi_valor) } }
          : { IPINT: { CST: dig(it.ipi_situacao_tributaria).padStart(2, "0") } }),
      }
      : undefined;
    return {
      nItem: num(it.numero_item, i + 1),
      prod: {
        cProd: String(it.codigo_produto ?? i + 1),
        cEAN: "SEM GTIN",
        xProd: it.descricao,
        NCM: dig(it.codigo_ncm) || "00000000",
        CFOP: Number(dig(it.cfop)),
        uCom: it.unidade_comercial || "UN",
        qCom,
        vUnCom,
        vProd,
        cEANTrib: "SEM GTIN",
        uTrib: it.unidade_tributavel || it.unidade_comercial || "UN",
        qTrib: num(it.quantidade_tributavel, qCom),
        vUnTrib: num(it.valor_unitario_tributavel, vUnCom),
        vFrete: m(it.valor_frete) || undefined,
        vSeg: m(it.valor_seguro) || undefined,
        vDesc: m(it.valor_desconto) || undefined,
        vOutro: m(it.valor_outras_despesas) || undefined,
        indTot: 1,
      },
      imposto: {
        ICMS: grupoIcms(it, crt),
        IPI: ipi,
        PIS: grupoPisCofins(it, "pis"),
        COFINS: grupoPisCofins(it, "cofins"),
        IBSCBS: grupoIbsCbs(it),
      },
      infAdProd: it.informacoes_adicionais_item,
    };
  });

  const soma = (campo: string) => r2(items.reduce((t, it) => t + num(it[campo]), 0));
  const vProd = r2(det.reduce((t, d) => t + d.prod.vProd, 0));
  const vFrete = soma("valor_frete"), vSeg = soma("valor_seguro"), vDesc = soma("valor_desconto");
  const vOutro = soma("valor_outras_despesas"), vIPI = soma("ipi_valor");
  const vNF = r2(vProd + vFrete + vSeg + vOutro + vIPI - vDesc);

  const nfRef = Array.isArray(n.notas_referenciadas)
    ? n.notas_referenciadas.map((r: Rec) => {
      if (r.chave_nfe) return { refNFe: dig(r.chave_nfe) };
      if (r.numero_nf_produtor) {
        return {
          refNFP: {
            cUF: UF_CODIGO[String(r.uf_nf_produtor ?? ufEmit).toUpperCase()],
            AAMM: dig(r.mes_nf_produtor),
            ...(dig(r.cpf_nf_produtor) ? { CPF: dig(r.cpf_nf_produtor) } : { CNPJ: dig(r.cnpj_nf_produtor) || undefined }),
            IE: dig(r.inscricao_estadual_nf_produtor) || "ISENTO",
            mod: String(r.modelo_nf_produtor ?? "04").padStart(2, "0"),
            serie: num(r.serie_nf_produtor),
            nNF: num(r.numero_nf_produtor),
          },
        };
      }
      return undefined;
    })
    : undefined;

  const ibsItens = det.filter((d) => d.imposto.IBSCBS);
  // Soma a partir dos grupos já montados (respeita diferimento)
  const somaG = (grupo: string, campo: string) => r2(ibsItens.reduce((t, d) => {
    const g = (d.imposto.IBSCBS as any).gIBSCBS[grupo] || {};
    return t + num(campo === "vDif" ? g.gDif?.vDif : g[campo]);
  }, 0));
  const IBSCBSTot = ibsItens.length
    ? {
      vBCIBSCBS: r2(ibsItens.reduce((t, d) => t + num(d.imposto.IBSCBS!.gIBSCBS.vBC), 0)),
      gIBS: {
        gIBSUF: { vDif: somaG("gIBSUF", "vDif"), vDevTrib: 0, vIBSUF: somaG("gIBSUF", "vIBSUF") },
        gIBSMun: { vDif: somaG("gIBSMun", "vDif"), vDevTrib: 0, vIBSMun: somaG("gIBSMun", "vIBSMun") },
        vIBS: r2(somaG("gIBSUF", "vIBSUF") + somaG("gIBSMun", "vIBSMun")),
        vCredPres: 0, vCredPresCondSus: 0,
      },
      gCBS: { vDif: somaG("gCBS", "vDif"), vDevTrib: 0, vCBS: somaG("gCBS", "vCBS"), vCredPres: 0, vCredPresCondSus: 0 },
    }
    : undefined;

  const tpAmb = ambiente === 2 ? 2 : 1;
  const destDoc = dig(n.cpf_destinatario || n.cnpj_destinatario);
  const emitDoc = dig(n.cpf_emitente || n.cnpj_emitente);
  const transpDoc = dig(n.cpf_transportador || n.cnpj_transportador);
  const indIEDest = num(n.indicador_inscricao_estadual_destinatario, 9);

  const formaPag = num(n.forma_pagamento, 0);
  const tPag = num(n.meio_pagamento, 90); // 90 = sem pagamento (padrão)
  const detPag = tPag === 90
    ? [{ indPag: 0, tPag: "90", vPag: 0 }]
    : [{ indPag: formaPag === 1 ? 1 : 0, tPag: String(tPag).padStart(2, "0"), vPag: vNF }];

  return clean({
    ambiente: tpAmb === 2 ? "homologacao" : "producao",
    referencia,
    infNFe: {
      versao: "4.00",
      ide: {
        cUF,
        natOp: n.natureza_operacao,
        mod: 55,
        serie: num(n.serie, 1),
        nNF: num(n.numero),
        dhEmi: n.data_emissao || dataHoraEmissaoSegura(),
        ...(n.data_saida_entrada ? { dhSaiEnt: n.data_saida_entrada } : {}),
        tpNF: num(n.tipo_documento, 1),
        idDest: ufDest === "EX" ? 3 : ufDest && ufDest !== ufEmit ? 2 : 1,
        cMunFG: Number(cMunEmit),
        tpImp: 1,
        tpEmis: 1,
        tpAmb,
        finNFe: num(n.finalidade_emissao, 1),
        indFinal: num(n.consumidor_final, 0),
        indPres: num(n.presenca_comprador, 0),
        // NT 2020.006: obrigatório quando indPres ∈ {2,3,4,9}. 0 = sem intermediador.
        ...([2, 3, 4, 9].includes(num(n.presenca_comprador, 0))
          ? { indIntermed: num(n.indicador_intermediador, 0) }
          : {}),
        procEmi: 0,
        verProc: "Sisagro 1.0",
        NFref: nfRef && nfRef.length ? nfRef : undefined,
      },
      emit: {
        ...(emitDoc.length === 11 ? { CPF: emitDoc } : { CNPJ: emitDoc }),
        xNome: n.nome_emitente,
        xFant: n.nome_fantasia_emitente,
        enderEmit: endereco("emitente", n, cMunEmit),
        IE: dig(n.inscricao_estadual_emitente) || "ISENTO",
        CRT: crt,
      },
      dest: {
        ...(destDoc.length === 11 ? { CPF: destDoc } : destDoc.length === 14 ? { CNPJ: destDoc } : {}),
        xNome: tpAmb === 2 ? "NF-E EMITIDA EM AMBIENTE DE HOMOLOGACAO - SEM VALOR FISCAL" : n.nome_destinatario,
        enderDest: endereco("destinatario", n, cMunDest),
        indIEDest,
        IE: indIEDest === 1 ? dig(n.inscricao_estadual_destinatario) : undefined,
        email: n.email_destinatario,
      },
      det,
      total: {
        ICMSTot: {
          // Totais calculados a partir dos grupos efetivamente enviados nos itens
          // (ex.: CST 40/41/50 não têm vBC) — evita Rejeição 531/532.
          vBC: somaGrupo(det, "ICMS", "vBC"), vICMS: somaGrupo(det, "ICMS", "vICMS"), vICMSDeson: 0, vFCP: 0,
          vBCST: 0, vST: 0, vFCPST: 0, vFCPSTRet: 0, vProd, vFrete, vSeg, vDesc, vII: 0,
          vIPI, vIPIDevol: 0, vPIS: somaGrupo(det, "PIS", "vPIS"), vCOFINS: somaGrupo(det, "COFINS", "vCOFINS"), vOutro, vNF,
        },
        IBSCBSTot,
      },
      transp: {
        modFrete: num(n.modalidade_frete, 9),
        transporta: n.nome_transportador || transpDoc
          ? {
            ...(transpDoc.length === 11 ? { CPF: transpDoc } : transpDoc.length === 14 ? { CNPJ: transpDoc } : {}),
            xNome: n.nome_transportador,
            IE: dig(n.inscricao_estadual_transportador) || undefined,
            xEnder: n.endereco_transportador,
            xMun: n.municipio_transportador,
            UF: n.uf_transportador,
          }
          : undefined,
        veicTransp: n.veiculo_placa ? { placa: String(n.veiculo_placa).replace(/[^A-Z0-9]/gi, "").toUpperCase(), UF: n.veiculo_uf } : undefined,
      },
      pag: { detPag },
      infAdic: {
        infAdFisco: n.informacoes_adicionais_fisco,
        infCpl: n.informacoes_adicionais_contribuinte,
      },
    },
  });
}

/** Extrai mensagem legível do retorno de erro da ACBr API. */
export function mensagemErroAcbr(d: Rec | null | undefined): string {
  if (!d) return "Erro desconhecido na ACBr API";
  const e = d.error ?? d;
  const partes: string[] = [];
  if (e?.message) partes.push(String(e.message));
  if (Array.isArray(e?.errors)) {
    for (const x of e.errors) partes.push(typeof x === "string" ? x : x?.message ?? JSON.stringify(x));
  }
  const aut = d.autorizacao;
  if (aut?.motivo_status) partes.push(`Rejeição ${aut.codigo_status ?? ""}: ${aut.motivo_status}`.trim());
  if (d.mensagem_sefaz) partes.push(d.mensagem_sefaz);
  if (d.mensagem) partes.push(d.mensagem);
  return [...new Set(partes.filter(Boolean))].join(" | ") || "Erro desconhecido na ACBr API";
}
