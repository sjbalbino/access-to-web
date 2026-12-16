import { formatInTimeZone } from "date-fns-tz";
import { supabase } from "@/integrations/supabase/client";

export interface NotaVendaDireta {
  id: string;
  numero: number | null;
  serie: number | null;
  status: string | null;
  operacao: number | null;
  finalidade: number | null;
  remessa_venda_id: string | null;
  info_complementar: string | null;
  data_emissao: string | null;
  dest_nome: string | null;
  cliente_fornecedor_id: string | null;
  inscricao_produtor_id: string | null;
}

export interface VendaDiretaRow {
  nota_id: string;
  safra_id: string | null;
  numero: string;
  data: string;
  vendedor_id: string | null;
  vendedor: string;
  comprador_id: string | null;
  comprador: string;
  produto: string;
  quantidade: number;
  unidade: string;
  kg: number | null;
  valor: number;
}

export interface FiltrosVendasDiretas {
  safraId: string;
  dataInicial?: string;
  dataFinal?: string;
  compradorId?: string;
  compradorDocumento?: string;
  inscricaoId?: string;
}

// Check both link directions and legacy contract text: a missing origin UUID
// alone does not prove that an authorized invoice is a sale without contract.
export function ehVendaDireta(nota: NotaVendaDireta, vinculadas: ReadonlySet<string>): boolean {
  return ["autorizado", "autorizada"].includes(nota.status?.toLowerCase() || "")
    && nota.operacao === 1 && nota.finalidade === 1
    && !nota.remessa_venda_id && !vinculadas.has(nota.id)
    && !/contrato\s+de\s+venda\s*(?:n[º°o.]*)?\s*\d/i.test(nota.info_complementar || "");
}

export function safraVendaCompativel(safraNota: string | null, safraSelecionada?: string): boolean {
  return !safraNota || !safraSelecionada || safraNota === safraSelecionada;
}

// Palavras que aparecem no nome da cultura/safra mas não identificam o produto
// (ex.: "AVEIA BRANCA 2026" -> só "AVEIA" e "BRANCA" identificam a cultura).
const PALAVRAS_NEUTRAS = new Set([
  "SAFRA", "SAFRAS", "SAFRINHA", "INDUSTRIA", "INDUSTRIAL", "SEMENTE", "SEMENTES",
  "IRRIGADO", "IRRIGADA", "SEQUEIRO", "SEQUEIRA", "VERDE", "SECO", "SECA",
  "GRAO", "GRAOS", "TIPO", "CULTURA", "PRODUCAO", "ORGANICO", "ORGANICA",
  "TRANSGENICO", "TRANSGENICA", "CONVENCIONAL", "RR", "BT", "DE", "DA", "DO",
]);

export function normalizarTexto(valor: string | null | undefined): string {
  return (valor || "")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
}

/**
 * Diz se o produto da nota pertence à cultura/safra selecionada.
 * Ex.: safra "AVEIA BRANCA 2026" aceita "AVEIA INDUSTRIA" e "AVEIA BRANCA".
 * Sem informação suficiente (produto ou cultura vazios) não descarta a linha.
 */
export function produtoPertenceSafra(
  produto: string | null | undefined,
  culturaOuSafra: string | null | undefined,
): boolean {
  const p = normalizarTexto(produto);
  const c = normalizarTexto(culturaOuSafra);
  if (!p || !c) return true;
  if (p.includes(c)) return true;
  const tokens = c.split(" ").filter(t => t.length >= 3 && !PALAVRAS_NEUTRAS.has(t) && !/^\d+$/.test(t));
  if (!tokens.length) return true;
  return tokens.some(t => p.includes(t));
}

export function cfopVendaDireta(cfop: string | null): boolean {
  return /^[56](101|102|103|104|105|106|116|117|118|119|120)$|^7(101|102|105|106|127)$/.test(cfop || "");
}

export function quantidadeVendaKg(quantidade: number, unidade: string, pesoSaco?: number | null): number | null {
  const u = unidade.trim().toUpperCase();
  if (["KG", "KGS", "QUILO", "QUILOGRAMA"].includes(u)) return quantidade;
  if (["T", "TON", "TONELADA"].includes(u)) return quantidade * 1000;
  if (["SC", "SACA", "SACAS"].includes(u) && pesoSaco && pesoSaco > 0) return quantidade * pesoSaco;
  return null; // Never treat units, bags of unknown weight, or bales as kg.
}

export async function lerTodasPaginas<T>(ler: (offset: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await ler(rows.length);
    if (error) throw new Error(error.message);
    if (!data?.length) return rows;
    rows.push(...data);
  }
}

export async function carregarVendasDiretas(filtros: FiltrosVendasDiretas): Promise<VendaDiretaRow[]> {
  const { data: safra, error: erroSafra } = await supabase.from("safras")
    .select("tenant_id, nome, cultura:cultura_id(nome)").eq("id", filtros.safraId).single();
  if (erroSafra || !safra?.tenant_id) throw new Error(erroSafra?.message || "Safra não encontrada.");
  // Só entram produtos que pertencem à cultura/safra escolhida
  // (ex.: safra AVEIA BRANCA 2026 -> "AVEIA INDUSTRIA" e "AVEIA BRANCA").
  const rotulosSafra = [((safra as any)?.cultura?.nome as string | null) || null, safra.nome || null]
    .filter((r): r is string => !!r && r.trim().length > 0);
  const notas = await lerTodasPaginas((offset) => {
    let query = supabase.from("notas_fiscais")
      .select("id, numero, serie, status, operacao, finalidade, remessa_venda_id, info_complementar, data_emissao, dest_nome, cliente_fornecedor_id, inscricao_produtor_id, dest_cpf_cnpj, safra_id")
      .in("status", ["autorizado", "autorizada"]).eq("operacao", 1).eq("finalidade", 1)
      .is("remessa_venda_id", null).eq("tenant_id", safra.tenant_id);
    if (filtros.safraId) query = query.or(`safra_id.eq.${filtros.safraId},safra_id.is.null`);
    if (filtros.dataInicial) query = query.gte("data_emissao", `${filtros.dataInicial}T00:00:00-03:00`);
    if (filtros.dataFinal) query = query.lte("data_emissao", `${filtros.dataFinal}T23:59:59.999-03:00`);
    if (filtros.inscricaoId) query = query.eq("inscricao_produtor_id", filtros.inscricaoId);
    return query.order("id").range(offset, offset + 499);
  });
  const vinculadas = new Set<string>();
  // Batch IN filters to keep requests small; paginate even short responses.
  for (let start = 0; start < notas.length; start += 100) {
    const refs = await lerTodasPaginas((offset) => supabase.from("remessas_venda")
      .select("id, nota_fiscal_id").in("nota_fiscal_id", notas.slice(start, start + 100).map(n => n.id))
      .order("id").range(offset, offset + 499));
    refs.forEach(r => { if (r.nota_fiscal_id) vinculadas.add(r.nota_fiscal_id); });
  }
  const documento = filtros.compradorDocumento?.replace(/\D/g, "");
  const diretas = notas.filter(n => ehVendaDireta(n, vinculadas)
    && safraVendaCompativel(n.safra_id, filtros.safraId)
    && (!filtros.compradorId || n.cliente_fornecedor_id === filtros.compradorId
      || (!!documento && n.dest_cpf_cnpj?.replace(/\D/g, "") === documento)));
  if (!diretas.length) return [];
  const inscricoes: { id: string; inscricao_estadual: string | null; nome: string | null; produtor_id: string | null }[] = [];
  const inscricaoIds = [...new Set(diretas.map(n => n.inscricao_produtor_id).filter((id): id is string => !!id))];
  for (let start = 0; start < inscricaoIds.length; start += 100) {
    inscricoes.push(...await lerTodasPaginas(offset => supabase.from("inscricoes_produtor")
      .select("id, inscricao_estadual, nome, produtor_id").in("id", inscricaoIds.slice(start, start + 100))
      .order("id").range(offset, offset + 499)));
  }
  const produtores: { id: string; nome: string }[] = [];
  const produtorIds = [...new Set(inscricoes.map(i => i.produtor_id).filter((id): id is string => !!id))];
  for (let start = 0; start < produtorIds.length; start += 100) {
    produtores.push(...await lerTodasPaginas(offset => supabase.from("produtores")
      .select("id, nome").in("id", produtorIds.slice(start, start + 100))
      .order("id").range(offset, offset + 499)));
  }
  const produtorPorId = new Map(produtores.map(p => [p.id, p.nome]));
  const vendedorPorId = new Map(inscricoes.map(i => [i.id,
    `${(produtorPorId.get(i.produtor_id || "") || i.nome || "SEM NOME").toUpperCase()} - IE: ${i.inscricao_estadual || "-"}`]));
  const rows: VendaDiretaRow[] = [];
  for (let start = 0; start < diretas.length; start += 100) {
    const lote = diretas.slice(start, start + 100);
    const porId = new Map(lote.map(n => [n.id, n]));
    const itens = await lerTodasPaginas((offset) => supabase.from("notas_fiscais_itens")
      .select("id, nota_fiscal_id, descricao, cfop, quantidade, unidade, valor_total, produto:produtos(nome, peso_saco)")
      .in("nota_fiscal_id", lote.map(n => n.id)).order("id").range(offset, offset + 499));
    for (const item of itens) {
      const nota = porId.get(item.nota_fiscal_id);
      if (!nota || !cfopVendaDireta(item.cfop)) continue;
      const nomeProduto = item.descricao || item.produto?.nome || "";
      // Descarta itens de outra cultura (ex.: MILHO numa safra de AVEIA).
      if (rotulosSafra.length && !rotulosSafra.some(r => produtoPertenceSafra(nomeProduto, r))) continue;
      const quantidade = Number(item.quantidade) || 0;
      rows.push({
        nota_id: nota.id, safra_id: nota.safra_id, numero: `NF-e ${nota.numero ?? "-"}/${nota.serie ?? "-"}`,
        data: nota.data_emissao ? formatInTimeZone(nota.data_emissao, "America/Sao_Paulo", "yyyy-MM-dd") : "",
        vendedor_id: nota.inscricao_produtor_id,
        vendedor: vendedorPorId.get(nota.inscricao_produtor_id || "") || "SEM VENDEDOR",
        comprador_id: nota.cliente_fornecedor_id, comprador: nota.dest_nome || "SEM COMPRADOR",
        produto: item.descricao || item.produto?.nome || "-", quantidade, unidade: item.unidade || "-",
        kg: quantidadeVendaKg(quantidade, item.unidade || "", item.produto?.peso_saco), valor: Number(item.valor_total) || 0,
      });
    }
  }
  return rows.sort((a, b) => a.data.localeCompare(b.data) || a.numero.localeCompare(b.numero));
}