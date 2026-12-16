import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { desenharCabecalhoBrand, desenharRodapeBrand } from "./pdfBrand";
import { entregarRelatorio } from "./relatorioViewer";
import type { VendaDiretaRow } from "./vendasDiretasRelatorio";

export type VendasDiretasPdfOrientation = "portrait" | "landscape";
export type VendasDiretasPdfPageSize = "a4" | "a3" | "letter" | "legal";

/**
 * Anexa as vendas sem contrato ao final de um PDF já existente.
 * Cada grupo (com safra / sem safra) começa em uma nova página.
 */
export function adicionarVendasDiretasPdf(
  doc: jsPDF,
  rows: VendaDiretaRow[],
  periodo: string,
  opcoes?: { novaPagina?: boolean },
): void {
  if (!rows.length) return;
  let primeira = true;
  for (const comSafra of [true, false]) {
    const grupo = rows.filter(r => Boolean(r.safra_id) === comSafra);
    if (!grupo.length) continue;
    const novaPagina = primeira ? (opcoes?.novaPagina ?? true) : true;
    desenharGrupo(doc, grupo, periodo, comSafra, novaPagina);
    primeira = false;
  }
}

/**
 * Relatório independente de Vendas Sem Contrato (notas fiscais de venda
 * autorizadas que não estão vinculadas a nenhum contrato de venda).
 */
export function gerarVendasSemContratoPdf(
  rows: VendaDiretaRow[],
  filtrosTexto: string,
  opcoes?: {
    orientacao?: VendasDiretasPdfOrientation;
    tamanho?: VendasDiretasPdfPageSize;
    periodo?: string;
  },
): void {
  const doc = new jsPDF({
    orientation: opcoes?.orientacao ?? "landscape",
    format: opcoes?.tamanho ?? "a4",
  });
  const pageWidth = doc.internal.pageSize.getWidth();
  desenharCabecalhoBrand(doc);

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("RELATÓRIO DE VENDAS SEM CONTRATO", pageWidth / 2, 34, { align: "center" });
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.text(filtrosTexto, pageWidth / 2, 40, { align: "center" });

  adicionarVendasDiretasPdf(doc, rows, opcoes?.periodo ?? "Todas as emissões", { novaPagina: false });
  desenharRodapeBrand(doc);
  entregarRelatorio(doc, "relatorio_vendas_sem_contrato.pdf");
}

function desenharGrupo(
  doc: jsPDF,
  rows: VendaDiretaRow[],
  periodo: string,
  comSafra: boolean,
  novaPagina: boolean,
): void {
  if (novaPagina) doc.addPage();
  if (novaPagina) {
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("VENDAS SEM CONTRATO — NOTAS FISCAIS", 14, 34);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text(`${comSafra ? "Safra selecionada" : "Safra não informada"}. Período de emissão: ${periodo}.`, 14, 40);
    doc.text("Somente produtos da cultura da safra selecionada.", 14, 44);
  } else {
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text(`${comSafra ? "Safra selecionada" : "Safra não informada"}. Período de emissão: ${periodo}.`, 14, 44);
  }
  const numero = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(v);
  const kg = (v: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(Math.round(v));
  const dinheiro = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
  autoTable(doc, {
    startY: 48,
    margin: { top: 48, bottom: 16 },
    didDrawPage: () => { desenharCabecalhoBrand(doc); },
    head: [["NF-e/Série", "Data", "Vendedor / IE", "Comprador", "Produto", "Qtd / Un.", "Peso (kg)", "Valor produtos"]],
    body: [
      ...rows.map(r => [r.numero, r.data.split("-").reverse().join("/"), r.vendedor, r.comprador, r.produto,
        `${numero(r.quantidade)} ${r.unidade}`, r.kg === null ? "-" : kg(r.kg), dinheiro(r.valor)]),
      [{ content: "TOTAL VENDAS SEM CONTRATO", colSpan: 6 },
        kg(rows.reduce((s, r) => s + (r.kg ?? 0), 0)), dinheiro(rows.reduce((s, r) => s + r.valor, 0))],
    ],
    styles: { fontSize: 7, cellPadding: 1.2, overflow: "linebreak" },
    headStyles: { fillColor: [66, 66, 66] },
    columnStyles: { 0: { halign: "left" }, 1: { halign: "center" }, 2: { halign: "left" },
      3: { halign: "left" }, 4: { halign: "left" }, 5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" } },
    didParseCell: d => {
      if (d.section === "head") d.cell.styles.halign = d.column.index === 1 ? "center" : d.column.index >= 5 ? "right" : "left";
      if (d.section === "body" && d.row.index === rows.length) d.cell.styles.fontStyle = "bold";
    },
  });
}
