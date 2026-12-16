import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { desenharCabecalhoBrand, desenharRodapeBrand } from "./pdfBrand";
import { entregarRelatorio, type RelatorioSheet } from "./relatorioViewer";
import type { AnaliseSafra } from "./analiseSafra";

const moeda = (v: number | null | undefined): string =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

const numero = (v: number | null | undefined, dec = 0): string =>
  v === null || v === undefined
    ? "-"
    : new Intl.NumberFormat("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

const dataBr = (v: string | null | undefined): string => {
  if (!v) return "-";
  const d = String(v).slice(0, 10).split("-");
  return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : String(v);
};

/** Relatório gerencial completo da safra: plantio, colheita, custos e venda. */
export function gerarAnaliseSafraPdf(analise: AnaliseSafra): void {
  const doc = new jsPDF({ orientation: "landscape", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const k = analise.kpis;

  desenharCabecalhoBrand(doc);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("ANÁLISE GERENCIAL DA SAFRA", pageWidth / 2, 34, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const subtitulo = [
    `Safra: ${analise.safra.nome}`,
    analise.safra.cultura ? `Cultura: ${analise.safra.cultura}` : null,
    analise.safra.status ? `Situação: ${analise.safra.status}` : null,
    `Período: ${dataBr(analise.safra.dataInicio)} a ${dataBr(analise.safra.dataFim)}`,
  ]
    .filter(Boolean)
    .join("   •   ");
  doc.text(subtitulo, pageWidth / 2, 40, { align: "center" });

  // ---------- Indicadores ----------
  autoTable(doc, {
    startY: 46,
    margin: { left: 10, right: 10, top: 46, bottom: 16 },
    didDrawPage: () => { desenharCabecalhoBrand(doc); },
    head: [["Indicador", "Valor", "Indicador", "Valor"]],
    body: [
      ["Área plantada", `${numero(k.areaPlantadaHa, 1)} ha`, "Área colhida", `${numero(k.areaColhidaHa, 1)} ha`],
      ["Produção líquida", `${numero(k.sacas, 0)} sacas`, "Produtividade", k.produtividadeScHa ? `${numero(k.produtividadeScHa, 1)} sc/ha` : "-"],
      ["Custo total de produção", moeda(k.custoTotal), "Custo por saca", moeda(k.custoSaca)],
      ["Custo por hectare", moeda(k.custoHa), "Contratado", `${numero(k.contratadoKg / 60, 0)} sacas`],
      ["Vendido em contratos", `${numero(k.kgVendidoContrato / 60, 0)} sacas`, "Vendido sem contrato", `${numero(k.kgVendidoDireto / 60, 0)} sacas`],
      ["Receita realizada", moeda(k.receitaRealizada), "Preço médio por saca", moeda(k.precoMedioSaca)],
      ["Margem bruta", moeda(k.margemBruta), "Margem por hectare", moeda(k.margemHa)],
      ["% colhido", `${numero(k.percentualColhido, 1)}%`, "% vendido da produção", `${numero(k.percentualVendido, 1)}%`],
    ],
    styles: { fontSize: 8, cellPadding: 1.6 },
    headStyles: { fillColor: [66, 66, 66] },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 70 },
      1: { halign: "right", cellWidth: 60 },
      2: { fontStyle: "bold", cellWidth: 70 },
      3: { halign: "right", cellWidth: 60 },
    },
  });

  // ---------- Evolução mensal ----------
  if (analise.serieMensal.length) {
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6,
      margin: { left: 10, right: 10, top: 46, bottom: 16 },
      didDrawPage: () => { desenharCabecalhoBrand(doc); },
      head: [["Evolução mensal", "Plantio (ha)", "Colheita (sacas)", "Venda (sacas)", "Receita (R$)", "Custo (R$)"]],
      body: analise.serieMensal.map((m) => [
        m.label,
        numero(m.plantioHa, 1),
        numero(m.colheitaSacas, 0),
        numero(m.vendaSacas, 0),
        moeda(m.vendaValor),
        moeda(m.custoValor),
      ]),
      styles: { fontSize: 8, cellPadding: 1.4 },
      headStyles: { fillColor: [22, 101, 52] },
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right" },
        5: { halign: "right" },
      },
    });
  }

  // ---------- Por lavoura ----------
  if (analise.lavouras.length) {
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6,
      margin: { left: 10, right: 10, top: 46, bottom: 16 },
      didDrawPage: () => { desenharCabecalhoBrand(doc); },
      head: [["Lavoura", "Área (ha)", "Produção (sacas)", "Produtividade (sc/ha)", "Custo total", "Custo/saca"]],
      body: analise.lavouras.map((l) => [
        l.lavoura,
        numero(l.areaHa, 1),
        numero(l.producaoSacas, 0),
        l.produtividadeScHa === null ? "-" : numero(l.produtividadeScHa, 1),
        moeda(l.custoTotal),
        moeda(l.custoSaca),
      ]),
      styles: { fontSize: 8, cellPadding: 1.4 },
      headStyles: { fillColor: [30, 64, 175] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" } },
    });
  }

  // ---------- Composição de custos ----------
  if (analise.custos.length) {
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6,
      margin: { left: 10, right: 10, top: 46, bottom: 16 },
      didDrawPage: () => { desenharCabecalhoBrand(doc); },
      head: [["Composição de custos", "Total (R$)", "% do custo", "R$/ha"]],
      body: [
        ...analise.custos.map((c) => [c.label, moeda(c.total), `${numero(c.percentual, 1)}%`, moeda(c.custoHa)]),
        ["CUSTO TOTAL", moeda(k.custoTotal), "100,0%", moeda(k.custoHa)],
      ],
      styles: { fontSize: 8, cellPadding: 1.4 },
      headStyles: { fillColor: [180, 83, 9] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
      didParseCell: (d) => {
        if (d.section === "body" && d.row.index === analise.custos.length) d.cell.styles.fontStyle = "bold";
      },
    });
  }

  // ---------- Compradores ----------
  if (analise.compradores.length) {
    autoTable(doc, {
      startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6,
      margin: { left: 10, right: 10, top: 46, bottom: 16 },
      didDrawPage: () => { desenharCabecalhoBrand(doc); },
      head: [["Comprador", "Sacas", "Valor (R$)", "Preço médio/saca"]],
      body: analise.compradores.map((c) => [c.nome, numero(c.sacas, 0), moeda(c.valor), moeda(c.precoSaca)]),
      styles: { fontSize: 8, cellPadding: 1.4 },
      headStyles: { fillColor: [126, 34, 206] },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
    });
  }

  // ---------- Alertas ----------
  autoTable(doc, {
    startY: (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6,
    margin: { left: 10, right: 10, top: 46, bottom: 16 },
    didDrawPage: () => { desenharCabecalhoBrand(doc); },
    head: [["Pontos de atenção"]],
    body: analise.alertas.map((a) => [a]),
    styles: { fontSize: 8, cellPadding: 1.6, overflow: "linebreak" },
    headStyles: { fillColor: [190, 24, 93] },
  });

  desenharRodapeBrand(doc);
  entregarRelatorio(doc, `analise_safra_${analise.safra.nome.replace(/[^\w]+/g, "_").toLowerCase()}.pdf`);
}

/** Planilha (Excel) com as abas da análise da safra. */
export function planilhasAnaliseSafra(analise: AnaliseSafra): RelatorioSheet[] {
  const k = analise.kpis;
  return [
    {
      name: "Resumo",
      header: ["Indicador", "Valor"],
      rows: [
        ["Safra", analise.safra.nome],
        ["Cultura", analise.safra.cultura || "-"],
        ["Área plantada (ha)", k.areaPlantadaHa],
        ["Área colhida (ha)", k.areaColhidaHa],
        ["Produção líquida (sacas)", k.sacas],
        ["Produtividade (sc/ha)", k.produtividadeScHa],
        ["Custo total (R$)", k.custoTotal],
        ["Custo por saca (R$)", k.custoSaca],
        ["Custo por hectare (R$)", k.custoHa],
        ["Contratado (sacas)", k.contratadoKg / 60],
        ["Vendido em contratos (sacas)", k.kgVendidoContrato / 60],
        ["Vendido sem contrato (sacas)", k.kgVendidoDireto / 60],
        ["Receita realizada (R$)", k.receitaRealizada],
        ["Preço médio por saca (R$)", k.precoMedioSaca],
        ["Margem bruta (R$)", k.margemBruta],
        ["Margem por hectare (R$)", k.margemHa],
        ["% colhido", k.percentualColhido],
        ["% vendido", k.percentualVendido],
      ],
    },
    {
      name: "Evolução mensal",
      header: ["Mês", "Plantio (ha)", "Colheita (sacas)", "Venda (sacas)", "Receita (R$)", "Custo (R$)"],
      rows: analise.serieMensal.map((m) => [
        m.label,
        m.plantioHa,
        m.colheitaSacas,
        m.vendaSacas,
        m.vendaValor,
        m.custoValor,
      ]),
    },
    {
      name: "Lavouras",
      header: ["Lavoura", "Área (ha)", "Produção (sacas)", "Produtividade (sc/ha)", "Custo total", "Custo/saca"],
      rows: analise.lavouras.map((l) => [
        l.lavoura,
        l.areaHa,
        l.producaoSacas,
        l.produtividadeScHa,
        l.custoTotal,
        l.custoSaca,
      ]),
    },
    {
      name: "Custos",
      header: ["Composição", "Total (R$)", "% do custo", "R$/ha"],
      rows: analise.custos.map((c) => [c.label, c.total, c.percentual, c.custoHa]),
    },
    {
      name: "Compradores",
      header: ["Comprador", "Sacas", "Valor (R$)", "Preço médio/saca"],
      rows: analise.compradores.map((c) => [c.nome, c.sacas, c.valor, c.precoSaca]),
    },
  ];
}
