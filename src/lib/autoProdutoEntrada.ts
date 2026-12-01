import { supabase } from "@/integrations/supabase/client";

/** Dados do item do XML usados para localizar/criar o produto. */
export interface ItemXmlProduto {
  codigoProduto: string;
  descricao: string;
  ncm?: string | null;
  unidade?: string | null;
  valorUnitario?: number | null;
  codigoBarras?: string | null;
  cstIcms?: string | null;
  aliqIcms?: number | null;
  cstIpi?: string | null;
  aliqIpi?: number | null;
  cstPis?: string | null;
  aliqPis?: number | null;
  cstCofins?: string | null;
  aliqCofins?: number | null;
  cstIbsCbs?: string | null;
  cClassTrib?: string | null;
  aliqIbs?: number | null;
  aliqCbs?: number | null;
}

const norm = (s: string | null | undefined) =>
  (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toUpperCase();
const txt = (v?: string | null) => (v && v.trim() ? v.trim() : null);
const num = (v?: number | null) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);

/**
 * Para cada item da nota devolve o id do produto: procura pelo código do
 * fornecedor, pelo código de barras e depois pelo nome. Se não achar,
 * cadastra o produto com os dados fiscais do XML (NCM, EAN, CSTs, alíquotas),
 * unidade, preços, fornecedor principal e o grupo mais usado por produtos
 * do mesmo NCM.
 */
export async function resolverOuCriarProdutos(
  itens: ItemXmlProduto[],
  fornecedorId?: string | null,
): Promise<{ ids: (string | null)[]; criados: number }> {
  const [{ data: produtos, error }, { data: unidades }] = await Promise.all([
    supabase
      .from("produtos")
      .select("id, nome, cod_fornecedor, codigo_barras, ncm, grupo_id, grupo, conta_gerencial_id")
      .eq("ativo", true)
      .limit(10000),
    supabase.from("unidades_medida").select("id, sigla, codigo, descricao"),
  ]);
  if (error) throw error;

  const porCodigo = new Map<string, string>();
  const porEan = new Map<string, string>();
  const porNome = new Map<string, string>();
  // NCM -> contagem de grupos, para sugerir o grupo do produto novo
  const gruposPorNcm = new Map<string, Map<string, { n: number; grupo: string | null; conta: string | null }>>();
  for (const p of (produtos || []) as any[]) {
    if (p.cod_fornecedor) porCodigo.set(String(p.cod_fornecedor).trim(), p.id);
    if (p.codigo_barras) porEan.set(String(p.codigo_barras).trim(), p.id);
    if (p.nome && !porNome.has(norm(p.nome))) porNome.set(norm(p.nome), p.id);
    if (p.ncm && p.grupo_id) {
      const m = gruposPorNcm.get(p.ncm) || new Map();
      const cur = m.get(p.grupo_id) || { n: 0, grupo: p.grupo, conta: p.conta_gerencial_id };
      cur.n++;
      m.set(p.grupo_id, cur);
      gruposPorNcm.set(p.ncm, m);
    }
  }
  const grupoSugerido = (ncm?: string | null) => {
    const m = ncm ? gruposPorNcm.get(ncm) : undefined;
    if (!m) return null;
    let best: { id: string; grupo: string | null; conta: string | null; n: number } | null = null;
    m.forEach((v, id) => { if (!best || v.n > best.n) best = { id, ...v }; });
    return best;
  };
  const unidadeId = (sigla?: string | null) => {
    const s = norm(sigla);
    if (!s) return null;
    // Sinônimos comuns de unidade nos XMLs dos fornecedores
    const alias: Record<string, string[]> = {
      L: ["LT", "LITRO"], LTS: ["LT", "LITRO"], LITROS: ["LT", "LITRO"],
      UND: ["UN", "UNIDADE"], UNID: ["UN", "UNIDADE"], U: ["UN", "UNIDADE"],
      KGS: ["KG", "KILO"], QUILO: ["KG", "KILO"], T: ["TON", "TONELADA"], TN: ["TON", "TONELADA"],
      SC: ["SC", "SACOS"], SACO: ["SC", "SACOS"], GL: ["GL", "GALAO"], PCT: ["PCT", "PACOTE"],
    };
    const alvos = [s, ...(alias[s] || [])];
    for (const a of alvos) {
      const u = (unidades || []).find((x: any) => [x.sigla, x.descricao].some((v) => norm(v) === a));
      if (u) return u.id;
    }
    return null;
  };

  let criados = 0;
  const ids: (string | null)[] = [];
  for (const item of itens) {
    const cod = (item.codigoProduto || "").trim();
    const nome = (item.descricao || "").trim();
    const ean = txt(item.codigoBarras);
    let id = (cod && porCodigo.get(cod)) || (ean && porEan.get(ean)) || (nome && porNome.get(norm(nome))) || null;
    if (!id && nome) {
      const g = grupoSugerido(item.ncm);
      const { data, error: insErr } = await supabase
        .from("produtos")
        .insert({
          nome,
          artigo_nfe: nome,
          tipo: "insumo",
          cod_fornecedor: cod || null,
          codigo_barras: ean,
          ncm: txt(item.ncm),
          fornecedor_id: fornecedorId || null,
          grupo_id: g?.id ?? null,
          grupo: g?.grupo ?? null,
          conta_gerencial_id: g?.conta ?? null,
          descricao: `Importado do XML - Cód: ${cod}`,
          unidade_medida_id: unidadeId(item.unidade),
          preco_custo: num(item.valorUnitario),
          preco_venda: num(item.valorUnitario),
          preco_prazo: num(item.valorUnitario),
          cst_icms: txt(item.cstIcms),
          aliquota_icms: num(item.aliqIcms),
          cst_ipi: txt(item.cstIpi),
          aliquota_ipi: num(item.aliqIpi),
          cst_pis: txt(item.cstPis),
          aliquota_pis: num(item.aliqPis),
          cst_cofins: txt(item.cstCofins),
          aliquota_cofins: num(item.aliqCofins),
          cst_ibs: txt(item.cstIbsCbs),
          cst_cbs: txt(item.cstIbsCbs),
          cclass_trib_ibs: txt(item.cClassTrib),
          cclass_trib_cbs: txt(item.cClassTrib),
          aliquota_ibs: num(item.aliqIbs),
          aliquota_cbs: num(item.aliqCbs),
          ativo: true,
        } as any)
        .select("id")
        .single();
      if (insErr) throw insErr;
      id = data.id;
      criados++;
    }
    if (id) {
      if (cod) porCodigo.set(cod, id);
      if (ean) porEan.set(ean, id);
      porNome.set(norm(nome), id);
    }
    ids.push(id);
  }
  return { ids, criados };
}
