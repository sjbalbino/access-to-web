import { describe, expect, it } from "vitest";
import { cfopVendaDireta, ehVendaDireta, lerTodasPaginas, produtoPertenceSafra, quantidadeVendaKg, safraVendaCompativel, type NotaVendaDireta } from "./vendasDiretasRelatorio";
import { vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
const nota: NotaVendaDireta = { id: "direta", numero: 231, serie: 930, status: "autorizado", operacao: 1, finalidade: 1,
  remessa_venda_id: null, info_complementar: "", data_emissao: "2026-12-10", dest_nome: "Comprador",
  cliente_fornecedor_id: null, inscricao_produtor_id: null };

describe("Vendas sem contrato no relatório", () => {
  it("inclui notas autorizadas diretamente, nas duas grafias do status", () => {
    expect(ehVendaDireta(nota, new Set())).toBe(true);
    expect(ehVendaDireta({ ...nota, status: "autorizada" }, new Set())).toBe(true);
  });
  it("não repete vendas ligadas a remessas em qualquer direção ou pelo contrato legado", () => {
    expect(ehVendaDireta({ ...nota, remessa_venda_id: "remessa" }, new Set())).toBe(false);
    expect(ehVendaDireta(nota, new Set([nota.id]))).toBe(false);
    expect(ehVendaDireta({ ...nota, info_complementar: "Contrato de Venda nº 280 - Romaneio: 8870." }, new Set())).toBe(false);
  });
  it("exclui rascunhos, cancelamentos, devoluções, entradas e complementos", () => {
    for (const status of ["rascunho", "cancelada", "cancelado", "erro_autorizacao"]) expect(ehVendaDireta({ ...nota, status }, new Set())).toBe(false);
    expect(ehVendaDireta({ ...nota, finalidade: 4 }, new Set())).toBe(false);
    expect(ehVendaDireta({ ...nota, finalidade: 2 }, new Set())).toBe(false);
    expect(ehVendaDireta({ ...nota, operacao: 0 }, new Set())).toBe(false);
  });
  it("usa a safra cadastrada, exclui outras safras e mantém legadas sem safra separáveis", () => {
    expect(safraVendaCompativel("soja-2026", "soja-2026")).toBe(true);
    expect(safraVendaCompativel("soja-2025", "soja-2026")).toBe(false);
    expect(safraVendaCompativel(null, "soja-2026")).toBe(true);
  });
  it("lista apenas produtos da cultura da safra selecionada", () => {
    expect(produtoPertenceSafra("AVEIA INDUSTRIA", "AVEIA BRANCA 2026")).toBe(true);
    expect(produtoPertenceSafra("AVEIA BRANCA", "AVEIA BRANCA 2026")).toBe(true);
    expect(produtoPertenceSafra("Aveia Branca Indústria", "AVEIA BRANCA 2026")).toBe(true);
    expect(produtoPertenceSafra("MILHO EM GRAO", "AVEIA BRANCA 2026")).toBe(false);
    expect(produtoPertenceSafra("SOJA EM GRAO", "AVEIA")).toBe(false);
    expect(produtoPertenceSafra("", "AVEIA BRANCA 2026")).toBe(true);
    expect(produtoPertenceSafra("AVEIA INDUSTRIA", "")).toBe(true);
  });
  it("seleciona CFOP de venda e exclui depósito, remessa, compra e devolução", () => {
    for (const cfop of ["5101", "6101", "5102", "7101"]) expect(cfopVendaDireta(cfop)).toBe(true);
    for (const cfop of ["1101", "5905", "5910", "5202", "5922"]) expect(cfopVendaDireta(cfop)).toBe(false);
  });
  it("converte toneladas e sacas com peso conhecido sem inventar kg para unidades", () => {
    expect(quantidadeVendaKg(14958.6, "KG")).toBe(14958.6);
    expect(quantidadeVendaKg(2, "TON")).toBe(2000);
    expect(quantidadeVendaKg(10, "SC", 60)).toBe(600);
    expect(quantidadeVendaKg(39, "UN")).toBeNull();
    expect(quantidadeVendaKg(10, "SC")).toBeNull();
  });
  it("lê até página vazia mesmo com limite menor que o solicitado", async () => {
    const offsets: number[] = [];
    const rows = await lerTodasPaginas<number>(async offset => {
      offsets.push(offset);
      return { data: [10, 20, 30].slice(offset, offset + 1), error: null };
    });
    expect(rows).toEqual([10, 20, 30]);
    expect(offsets).toEqual([0, 1, 2, 3]);
  });
  it("não entrega relatório incompleto quando uma página falha", async () => {
    await expect(lerTodasPaginas(async () => ({ data: null, error: { message: "Falha de leitura" } }))).rejects.toThrow("Falha de leitura");
  });
});