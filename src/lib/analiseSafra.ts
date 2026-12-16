import { supabase } from "@/integrations/supabase/client";
import { carregarVendasDiretas, lerTodasPaginas, type VendaDiretaRow } from "./vendasDiretasRelatorio";
import { TIPOS_APLICACAO } from "@/hooks/useAplicacoes";

export const KG_POR_SACA = 60;

const LABEL_APLICACAO: Record<string, string> = TIPOS_APLICACAO.reduce(
  (acc, t) => ({ ...acc, [t.value]: t.label }),
  {} as Record<string, string>,
);

export interface SerieMensalAnalise {
  chave: string;
  label: string;
  plantioHa: number;
  colheitaSacas: number;
  vendaSacas: number;
  vendaValor: number;
  custoValor: number;
}

export interface LavouraAnalise {
  controleId: string;
  lavoura: string;
  areaHa: number;
  producaoSacas: number;
  produtividadeScHa: number | null;
  custoTotal: number;
  custoSaca: number | null;
  custoHa: number | null;
}

export interface CustoComposicaoAnalise {
  chave: string;
  label: string;
  total: number;
  percentual: number;
  custoHa: number | null;
}

export interface CompradorAnalise {
  nome: string;
  kg: number;
  sacas: number;
  valor: number;
  precoSaca: number | null;
}

export interface AnaliseSafraKpis {
  areaPlantadaHa: number;
  areaColhidaHa: number;
  producaoKg: number;
  producaoLiquidaKg: number;
  sacas: number;
  produtividadeScHa: number | null;
  custoTotal: number;
  custoHa: number | null;
  custoSaca: number | null;
  contratadoKg: number;
  contratadoValor: number;
  kgVendidoContrato: number;
  valorVendidoContrato: number;
  kgVendidoDireto: number;
  valorVendidoDireto: number;
  kgVendido: number;
  receitaRealizada: number;
  saldoContratosKg: number;
  precoMedioSaca: number | null;
  margemBruta: number;
  margemHa: number | null;
  percentualColhido: number;
  percentualVendido: number;
  totalContratos: number;
  totalNotasDiretas: number;
}

export interface AnaliseSafra {
  safra: {
    id: string;
    nome: string;
    cultura: string | null;
    status: string | null;
    dataInicio: string | null;
    dataFim: string | null;
  };
  kpis: AnaliseSafraKpis;
  serieMensal: SerieMensalAnalise[];
  lavouras: LavouraAnalise[];
  custos: CustoComposicaoAnalise[];
  compradores: CompradorAnalise[];
  alertas: string[];
}

interface ControleRow {
  id: string;
  area_total: number | null;
  ha_plantado: number | null;
  lavoura: string;
}

interface PlantioRow {
  controle_lavoura_id: string | null;
  data_plantio: string | null;
  area_plantada: number | null;
  valor_total: number | null;
}

interface ColheitaRow {
  controle_lavoura_id: string | null;
  data_colheita: string | null;
  area_colhida: number | null;
  producao_kg: number | null;
  producao_liquida_kg: number | null;
}

interface AplicacaoRow {
  controle_lavoura_id: string | null;
  data_aplicacao: string | null;
  tipo: string | null;
  valor_total: number | null;
}

interface ContratoRow {
  id: string;
  quantidade_kg: number | null;
  valor_total: number | null;
  comprador: string;
}

interface RemessaRow {
  contrato_venda_id: string;
  data_remessa: string | null;
  kg_remessa: number | null;
  valor_remessa: number | null;
  status: string | null;
}

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** Pagina qualquer consulta do Supabase sem brigar com os tipos gerados dos joins. */
function paginar<T>(ler: (offset: number) => unknown): Promise<T[]> {
  return lerTodasPaginas<T>(
    ler as (offset: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  );
}

const dia = (v: string | null | undefined): string => (v ? String(v).slice(0, 10) : "");

const mesChave = (v: string | null | undefined): string => {
  const d = dia(v);
  return d.length >= 7 ? d.slice(0, 7) : "";
};

const mesLabel = (chave: string): string => {
  const [ano, mes] = chave.split("-");
  return `${mes}/${ano}`;
};

/** Carrega e consolida toda a jornada da safra: plantio, colheita, custos e venda. */
export async function carregarAnaliseSafra(safraId: string): Promise<AnaliseSafra> {
  const { data: safraRaw, error: erroSafra } = await supabase
    .from("safras")
    .select("id, nome, status, data_inicio, data_fim, cultura:cultura_id(nome)")
    .eq("id", safraId)
    .maybeSingle();
  if (erroSafra) throw new Error(erroSafra.message);
  if (!safraRaw) throw new Error("Safra não encontrada.");

  const safra = safraRaw as unknown as {
    id: string;
    nome: string;
    status: string | null;
    data_inicio: string | null;
    data_fim: string | null;
    cultura: { nome: string } | null;
  };

  const controlesRaw = await paginar<{
    id: string;
    area_total: number | null;
    ha_plantado: number | null;
    lavouras: { nome: string } | null;
  }>((offset) =>
    supabase
      .from("controle_lavouras")
      .select("id, area_total, ha_plantado, lavouras:lavoura_id(nome)")
      .eq("safra_id", safraId)
      .order("id")
      .range(offset, offset + 499),
  );
  const controles: ControleRow[] = controlesRaw.map((c) => ({
    id: c.id,
    area_total: c.area_total,
    ha_plantado: c.ha_plantado,
    lavoura: c.lavouras?.nome || "Lavoura sem nome",
  }));

  const controleIds = controles.map((c) => c.id);

  let plantios: PlantioRow[] = [];
  let colheitas: ColheitaRow[] = [];
  let aplicacoes: AplicacaoRow[] = [];

  if (controleIds.length) {
    const [resPlantios, resColheitas, resAplicacoes] = await Promise.all([
      paginar<PlantioRow>((offset) =>
        supabase
          .from("plantios")
          .select("id, controle_lavoura_id, data_plantio, area_plantada, valor_total")
          .in("controle_lavoura_id", controleIds)
          .order("id")
          .range(offset, offset + 499),
      ),
      paginar<ColheitaRow>((offset) =>
        supabase
          .from("colheitas")
          .select("id, controle_lavoura_id, data_colheita, area_colhida, producao_kg, producao_liquida_kg")
          .in("controle_lavoura_id", controleIds)
          .order("id")
          .range(offset, offset + 499),
      ),
      paginar<AplicacaoRow>((offset) =>
        supabase
          .from("aplicacoes")
          .select("id, controle_lavoura_id, data_aplicacao, tipo, valor_total")
          .in("controle_lavoura_id", controleIds)
          .order("id")
          .range(offset, offset + 499),
      ),
    ]);
    plantios = resPlantios;
    colheitas = resColheitas;
    aplicacoes = resAplicacoes;
  }

  const contratosRaw = await paginar<{
    id: string;
    quantidade_kg: number | null;
    valor_total: number | null;
    comprador: { nome: string } | null;
  }>((offset) =>
    supabase
      .from("contratos_venda")
      .select("id, quantidade_kg, valor_total, comprador:clientes_fornecedores(nome)")
      .eq("safra_id", safraId)
      .order("id")
      .range(offset, offset + 499),
  );
  const contratos: ContratoRow[] = contratosRaw.map((c) => ({
    id: c.id,
    quantidade_kg: c.quantidade_kg,
    valor_total: c.valor_total,
    comprador: c.comprador?.nome || "Comprador não informado",
  }));

  const contratoIds = contratos.map((c) => c.id);
  const remessas: RemessaRow[] = contratoIds.length
    ? await paginar<RemessaRow>((offset) =>
        supabase
          .from("remessas_venda")
          .select("id, contrato_venda_id, data_remessa, kg_remessa, valor_remessa, status")
          .in("contrato_venda_id", contratoIds)
          .order("id")
          .range(offset, offset + 499),
      )
    : [];

  const vendasDiretas: VendaDiretaRow[] = await carregarVendasDiretas({ safraId }).catch(
    () => [] as VendaDiretaRow[],
  );

  // ---------- Área e produção ----------
  const areaPlantadaHa =
    plantios.reduce((s, p) => s + num(p.area_plantada), 0) ||
    controles.reduce((s, c) => s + num(c.ha_plantado), 0) ||
    controles.reduce((s, c) => s + num(c.area_total), 0);

  const areaColhidaHa = colheitas.reduce((s, c) => s + num(c.area_colhida), 0);
  const producaoKg = colheitas.reduce((s, c) => s + num(c.producao_kg), 0);
  const producaoLiquidaKg = colheitas.reduce(
    (s, c) => s + (c.producao_liquida_kg === null ? num(c.producao_kg) : num(c.producao_liquida_kg)),
    0,
  );
  const sacas = producaoLiquidaKg / KG_POR_SACA;
  const baseProdutividade = areaColhidaHa > 0 ? areaColhidaHa : areaPlantadaHa;
  const produtividadeScHa = baseProdutividade > 0 ? sacas / baseProdutividade : null;

  // ---------- Custos ----------
  const custoSementes = plantios.reduce((s, p) => s + num(p.valor_total), 0);
  const porTipo = new Map<string, number>();
  aplicacoes.forEach((a) => {
    const chave = a.tipo || "outros";
    porTipo.set(chave, (porTipo.get(chave) || 0) + num(a.valor_total));
  });
  const custoAplicacoes = Array.from(porTipo.values()).reduce((s, v) => s + v, 0);
  const custoTotal = custoSementes + custoAplicacoes;

  const custos: CustoComposicaoAnalise[] = [];
  if (custoSementes > 0) {
    custos.push({
      chave: "sementes",
      label: "Sementes (Plantio)",
      total: custoSementes,
      percentual: custoTotal > 0 ? (custoSementes / custoTotal) * 100 : 0,
      custoHa: areaPlantadaHa > 0 ? custoSementes / areaPlantadaHa : null,
    });
  }
  Array.from(porTipo.entries())
    .map(([chave, total]) => ({
      chave,
      label: LABEL_APLICACAO[chave] || chave,
      total,
      percentual: custoTotal > 0 ? (total / custoTotal) * 100 : 0,
      custoHa: areaPlantadaHa > 0 ? total / areaPlantadaHa : null,
    }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)
    .forEach((c) => custos.push(c));

  // ---------- Vendas ----------
  const remessasValidas = remessas.filter((r) => (r.status || "").toLowerCase() !== "cancelada");
  const kgVendidoContrato = remessasValidas.reduce((s, r) => s + num(r.kg_remessa), 0);
  const valorVendidoContrato = remessasValidas.reduce((s, r) => s + num(r.valor_remessa), 0);
  const contratadoKg = contratos.reduce((s, c) => s + num(c.quantidade_kg), 0);
  const contratadoValor = contratos.reduce((s, c) => s + num(c.valor_total), 0);

  const kgVendidoDireto = vendasDiretas.reduce((s, v) => s + num(v.kg), 0);
  const valorVendidoDireto = vendasDiretas.reduce((s, v) => s + num(v.valor), 0);

  const kgVendido = kgVendidoContrato + kgVendidoDireto;
  const receitaRealizada = valorVendidoContrato + valorVendidoDireto;
  const precoMedioSaca = kgVendido > 0 ? receitaRealizada / (kgVendido / KG_POR_SACA) : null;
  const margemBruta = receitaRealizada - custoTotal;

  // ---------- Série mensal ----------
  const meses = new Map<string, SerieMensalAnalise>();
  const garantirMes = (chave: string): SerieMensalAnalise => {
    const atual = meses.get(chave);
    if (atual) return atual;
    const novo: SerieMensalAnalise = {
      chave,
      label: mesLabel(chave),
      plantioHa: 0,
      colheitaSacas: 0,
      vendaSacas: 0,
      vendaValor: 0,
      custoValor: 0,
    };
    meses.set(chave, novo);
    return novo;
  };

  plantios.forEach((p) => {
    const k = mesChave(p.data_plantio);
    if (!k) return;
    const mes = garantirMes(k);
    mes.plantioHa += num(p.area_plantada);
    mes.custoValor += num(p.valor_total);
  });
  aplicacoes.forEach((a) => {
    const k = mesChave(a.data_aplicacao);
    if (!k) return;
    garantirMes(k).custoValor += num(a.valor_total);
  });
  colheitas.forEach((c) => {
    const k = mesChave(c.data_colheita);
    if (!k) return;
    const kg = c.producao_liquida_kg === null ? num(c.producao_kg) : num(c.producao_liquida_kg);
    garantirMes(k).colheitaSacas += kg / KG_POR_SACA;
  });
  const contratoPorId = new Map(contratos.map((c) => [c.id, c]));
  remessasValidas.forEach((r) => {
    const k = mesChave(r.data_remessa);
    if (!k) return;
    const mes = garantirMes(k);
    mes.vendaSacas += num(r.kg_remessa) / KG_POR_SACA;
    mes.vendaValor += num(r.valor_remessa);
  });
  vendasDiretas.forEach((v) => {
    const k = mesChave(v.data);
    if (!k) return;
    const mes = garantirMes(k);
    mes.vendaSacas += num(v.kg) / KG_POR_SACA;
    mes.vendaValor += num(v.valor);
  });

  const serieMensal = Array.from(meses.values()).sort((a, b) => a.chave.localeCompare(b.chave));

  // ---------- Por lavoura ----------
  const lavouras: LavouraAnalise[] = controles
    .map((c) => {
      const plantiosC = plantios.filter((p) => p.controle_lavoura_id === c.id);
      const colheitasC = colheitas.filter((h) => h.controle_lavoura_id === c.id);
      const aplicacoesC = aplicacoes.filter((a) => a.controle_lavoura_id === c.id);

      const area =
        plantiosC.reduce((s, p) => s + num(p.area_plantada), 0) ||
        num(c.ha_plantado) ||
        num(c.area_total);
      const kg = colheitasC.reduce(
        (s, h) => s + (h.producao_liquida_kg === null ? num(h.producao_kg) : num(h.producao_liquida_kg)),
        0,
      );
      const sc = kg / KG_POR_SACA;
      const custo =
        plantiosC.reduce((s, p) => s + num(p.valor_total), 0) +
        aplicacoesC.reduce((s, a) => s + num(a.valor_total), 0);

      return {
        controleId: c.id,
        lavoura: c.lavoura,
        areaHa: area,
        producaoSacas: sc,
        produtividadeScHa: area > 0 ? sc / area : null,
        custoTotal: custo,
        custoSaca: sc > 0 ? custo / sc : null,
        custoHa: area > 0 ? custo / area : null,
      };
    })
    .filter((l) => l.areaHa > 0 || l.producaoSacas > 0 || l.custoTotal > 0)
    .sort((a, b) => b.producaoSacas - a.producaoSacas);

  // ---------- Compradores ----------
  const porComprador = new Map<string, { kg: number; valor: number }>();
  const somarComprador = (nome: string, kg: number, valor: number) => {
    const atual = porComprador.get(nome) || { kg: 0, valor: 0 };
    atual.kg += kg;
    atual.valor += valor;
    porComprador.set(nome, atual);
  };
  remessasValidas.forEach((r) => {
    const contrato = contratoPorId.get(r.contrato_venda_id);
    somarComprador(contrato?.comprador || "Comprador não informado", num(r.kg_remessa), num(r.valor_remessa));
  });
  vendasDiretas.forEach((v) => somarComprador(v.comprador || "Comprador não informado", num(v.kg), num(v.valor)));

  const compradores: CompradorAnalise[] = Array.from(porComprador.entries())
    .map(([nome, v]) => ({
      nome,
      kg: v.kg,
      sacas: v.kg / KG_POR_SACA,
      valor: v.valor,
      precoSaca: v.kg > 0 ? v.valor / (v.kg / KG_POR_SACA) : null,
    }))
    .sort((a, b) => b.valor - a.valor);

  // ---------- Alertas gerenciais ----------
  const alertas: string[] = [];
  const percentualColhido = areaPlantadaHa > 0 ? (areaColhidaHa / areaPlantadaHa) * 100 : 0;
  const percentualVendido = sacas > 0 ? ((kgVendido / KG_POR_SACA) / sacas) * 100 : 0;
  const saldoContratosKg = contratadoKg - kgVendidoContrato;

  if (areaPlantadaHa > 0 && percentualColhido < 99.5) {
    alertas.push(
      `Colheita em andamento: ${percentualColhido.toFixed(1)}% da área plantada já foi colhida (${(areaPlantadaHa - areaColhidaHa).toFixed(1)} ha pendentes).`,
    );
  }
  if (saldoContratosKg > 0) {
    alertas.push(
      `Saldo de contratos a entregar: ${(saldoContratosKg / KG_POR_SACA).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} sacas.`,
    );
  }
  if (sacas > 0 && percentualVendido < 100) {
    alertas.push(
      `Produção ainda não vendida: ${(100 - percentualVendido).toFixed(1)}% da produção colhida (${(sacas - kgVendido / KG_POR_SACA).toLocaleString("pt-BR", { maximumFractionDigits: 0 })} sacas).`,
    );
  }
  if (precoMedioSaca !== null && custoTotal > 0 && sacas > 0) {
    const custoSaca = custoTotal / sacas;
    if (precoMedioSaca < custoSaca) {
      alertas.push(
        `Atenção: o preço médio de venda (${precoMedioSaca.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/saca) está abaixo do custo por saca (${custoSaca.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}/saca).`,
      );
    }
  }
  if (!alertas.length) {
    alertas.push("Safra equilibrada: colheita concluída, produção vendida e margem positiva.");
  }

  return {
    safra: {
      id: safra.id,
      nome: safra.nome,
      cultura: safra.cultura?.nome || null,
      status: safra.status,
      dataInicio: safra.data_inicio,
      dataFim: safra.data_fim,
    },
    kpis: {
      areaPlantadaHa,
      areaColhidaHa,
      producaoKg,
      producaoLiquidaKg,
      sacas,
      produtividadeScHa,
      custoTotal,
      custoHa: areaPlantadaHa > 0 ? custoTotal / areaPlantadaHa : null,
      custoSaca: sacas > 0 ? custoTotal / sacas : null,
      contratadoKg,
      contratadoValor,
      kgVendidoContrato,
      valorVendidoContrato,
      kgVendidoDireto,
      valorVendidoDireto,
      kgVendido,
      receitaRealizada,
      saldoContratosKg,
      precoMedioSaca,
      margemBruta,
      margemHa: areaPlantadaHa > 0 ? margemBruta / areaPlantadaHa : null,
      percentualColhido,
      percentualVendido,
      totalContratos: contratos.length,
      totalNotasDiretas: new Set(vendasDiretas.map((v) => v.nota_id)).size,
    },
    serieMensal,
    lavouras,
    custos,
    compradores,
    alertas,
  };
}

export interface ResumoSafraComparativo {
  safraId: string;
  nome: string;
  cultura: string | null;
  areaHa: number;
  sacas: number;
  produtividadeScHa: number | null;
  custoTotal: number;
  custoSaca: number | null;
  receita: number;
  precoMedioSaca: number | null;
  margemBruta: number;
  margemHa: number | null;
  percentualVendido: number;
}

/** Consolida o resumo de várias safras para o comparativo gerencial. */
export async function carregarComparativoSafras(safraIds: string[]): Promise<ResumoSafraComparativo[]> {
  const unicos = Array.from(new Set(safraIds.filter(Boolean)));
  const resultados = await Promise.all(unicos.map((id) => carregarAnaliseSafra(id).catch(() => null)));

  return resultados
    .filter((a): a is AnaliseSafra => !!a)
    .map((a) => ({
      safraId: a.safra.id,
      nome: a.safra.nome,
      cultura: a.safra.cultura,
      areaHa: a.kpis.areaPlantadaHa,
      sacas: a.kpis.sacas,
      produtividadeScHa: a.kpis.produtividadeScHa,
      custoTotal: a.kpis.custoTotal,
      custoSaca: a.kpis.custoSaca,
      receita: a.kpis.receitaRealizada,
      precoMedioSaca: a.kpis.precoMedioSaca,
      margemBruta: a.kpis.margemBruta,
      margemHa: a.kpis.margemHa,
      percentualVendido: a.kpis.percentualVendido,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
}
