import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { carregarEmpresaPdf, desenharLogo } from "@/lib/pdf/empresa";
import { entregarPdf } from "@/lib/pdf/entrega";
import { formatDate, hojeISO } from "@/lib/utils";
import type { ItemCompra, OrientacaoPdf } from "@/lib/types";

/** Relatório da lista de compras, um bloco por fornecedor (recebe um só grupo ou todos). */
export async function gerarPdfListaCompras(grupos: [string, ItemCompra[]][], orientacao: OrientacaoPdf = "portrait") {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: orientacao });
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const empresa = await carregarEmpresaPdf();
  const itens = grupos.flatMap(([, lista]) => lista);
  const comComprados = itens.some((i) => i.status === "comprada");

  let y = 42;
  for (const [fornecedor, lista] of grupos) {
    // o título não pode ficar sozinho no pé da página
    if (y > pageHeight - 55) {
      doc.addPage();
      y = 42;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(45, 45, 45);
    doc.text(`${fornecedor} (${lista.length})`, margin, y);
    autoTable(doc, {
      startY: y + 2,
      head: [["Quant.", "Descrição", "Data", "Vendedor", "Telefone", ...(comComprados ? ["Situação"] : [])]],
      body: lista.map((i) => [
        String(Number(i.quantidade)),
        i.descricao,
        formatDate(i.data),
        i.vendedor ?? "",
        i.telefone ?? "",
        ...(comComprados ? [i.status === "comprada" ? "Comprado" : "A comprar"] : []),
      ]),
      theme: "grid",
      margin: { top: 42, left: margin, right: margin, bottom: 30 },
      styles: { font: "helvetica", fontSize: 9, cellPadding: 2, lineColor: [150, 150, 150], lineWidth: 0.2 },
      headStyles: { fillColor: empresa.cor, textColor: [255, 255, 255], fontStyle: "bold" },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
  }

  const total = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= total; pagina++) {
    doc.setPage(pagina);
    desenharLogo(doc, empresa.logo, margin, 8, 55, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(...empresa.cor);
    doc.text("LISTA DE COMPRAS", pageWidth - margin, 17, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    doc.text(`${itens.length} item(ns) · emitido em ${formatDate(hojeISO())}`, pageWidth - margin, 24, { align: "right" });
    doc.setDrawColor(...empresa.cor);
    doc.setLineWidth(0.8);
    doc.line(margin, 32, pageWidth - margin, 32);

    doc.setFontSize(8);
    doc.text(empresa.nome, pageWidth / 2, pageHeight - 18, { align: "center" });
    doc.text(empresa.documento, pageWidth / 2, pageHeight - 14, { align: "center" });
    doc.text(empresa.contato, pageWidth / 2, pageHeight - 10, { align: "center" });
    doc.text(`Pág. ${pagina} de ${total}`, pageWidth - margin, pageHeight - 4, { align: "right" });
  }

  const sufixo = grupos.length === 1 ? grupos[0][0].replace(/[^\p{L}\p{N}]+/gu, "-") : "todos";
  entregarPdf(doc, `Lista-de-compras-${sufixo}.pdf`);
}
