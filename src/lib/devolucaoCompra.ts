/**
 * Regras de devolução parcial de compra e de exclusividade entre
 * contra-nota e devolução para uma mesma entrada de NF-e.
 */

export interface ItemEntradaBase {
  id: string;
  codigo: string;
  descricao: string;
  quantidade: number;
}

export interface ItemDevolvido {
  codigo: string;
  descricao: string;
  quantidade: number;
}

export interface SaldoItemDevolucao {
  devolvido: number;
  saldo: number;
}

const norm = (s: string) => (s || '').trim().toUpperCase().replace(/\s+/g, ' ');
const chaveItem = (codigo: string, descricao: string) => `${norm(codigo)}|${norm(descricao)}`;
const arred = (v: number) => Math.round(v * 10000) / 10000;

/**
 * Calcula, por item da entrada, quanto já foi devolvido (somando as devoluções
 * ativas) e quanto ainda pode ser devolvido. Itens iguais repetidos na nota
 * recebem a quantidade devolvida na ordem em que aparecem.
 */
export function calcularSaldosDevolucao(
  itensEntrada: ItemEntradaBase[],
  itensDevolvidos: ItemDevolvido[],
): Record<string, SaldoItemDevolucao> {
  const pendente: Record<string, number> = {};
  for (const d of itensDevolvidos) {
    const k = chaveItem(d.codigo, d.descricao);
    pendente[k] = (pendente[k] || 0) + Number(d.quantidade || 0);
  }
  const out: Record<string, SaldoItemDevolucao> = {};
  for (const it of itensEntrada) {
    const k = chaveItem(it.codigo, it.descricao);
    const qtd = Number(it.quantidade || 0);
    const usado = Math.min(qtd, pendente[k] || 0);
    pendente[k] = (pendente[k] || 0) - usado;
    out[it.id] = { devolvido: arred(usado), saldo: arred(qtd - usado) };
  }
  return out;
}

/** Verdadeiro quando todos os itens da entrada já foram totalmente devolvidos. */
export function devolucaoCompleta(saldos: Record<string, SaldoItemDevolucao>): boolean {
  const lista = Object.values(saldos);
  return lista.length > 0 && lista.every((s) => s.saldo <= 0);
}

export interface EstadoEntradaNotas {
  finalizada: boolean;
  contraNotaAtiva: boolean;
  devolucaoAtiva: boolean;
  devolucaoCompleta: boolean;
}

/** Contra-nota: só uma por entrada e nunca junto com uma devolução válida. */
export function podeEmitirContraNota(e: EstadoEntradaNotas): boolean {
  return e.finalizada && !e.contraNotaAtiva && !e.devolucaoAtiva;
}

/** Devolução: permitida várias vezes (parcial) até zerar o saldo, e nunca junto com contra-nota válida. */
export function podeEmitirDevolucao(e: EstadoEntradaNotas): boolean {
  return e.finalizada && !e.contraNotaAtiva && !e.devolucaoCompleta;
}

/** Converte uma linha de entradas_nfe_itens no formato usado pelo cálculo (mesmos campos gravados na NF-e de devolução). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapItemEntradaDevolucao(it: any): ItemEntradaBase {
  return {
    id: it.id,
    codigo: it.produto_xml_codigo || it.produto?.codigo || '',
    descricao: it.produto_xml_descricao || it.produto?.nome || '',
    quantidade: Number(it.quantidade || 0),
  };
}
