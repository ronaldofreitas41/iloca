import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { carregarEmpresaPdf, desenharLogo } from "@/lib/pdf/empresa";
import { entregarPdf } from "@/lib/pdf/entrega";
import type { ChecklistModel, ChecklistItemTela, OrientacaoPdf } from "@/lib/types";

/** Checklists em branco para preencher à mão, um por página, só com os modelos recebidos. */
export async function gerarPdfChecklist(modelos: ChecklistModel[], itens: ChecklistItemTela[], orientacao: OrientacaoPdf = "portrait") {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: orientacao });
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const empresa = await carregarEmpresaPdf();

  const cabecalho = (nome: string) => {
    desenharLogo(doc, empresa.logo, margin, 8, 55, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...empresa.cor);
    const titulo = doc.splitTextToSize(`CHECKLIST ${nome}`.toUpperCase(), pageWidth - margin * 2 - 60);
    doc.text(titulo.slice(0, 2), pageWidth - margin, 16, { align: "right" });
    doc.setDrawColor(...empresa.cor);
    doc.setLineWidth(0.8);
    doc.line(margin, 32, pageWidth - margin, 32);
  };

  modelos.forEach((modelo, indice) => {
    if (indice > 0) doc.addPage();
    cabecalho(modelo.nome || "");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(45, 45, 45);
    doc.text("Placa: ______________    KM/Horímetro: ______________    Data: ____/____/______", margin, 40);

    const primeiraPagina = doc.getNumberOfPages();
    autoTable(doc, {
      startY: 45,
      head: [["Item", "OK", "Não", "Observação"]],
      body: itens.filter((item) => item.checklist_id === modelo.id).map((item) => [String(item.texto ?? "").toUpperCase(), "", "", ""]),
      theme: "grid",
      margin: { top: 37, left: margin, right: margin, bottom: 30 },
      styles: { font: "helvetica", fontSize: 9, cellPadding: 2.5, lineColor: [150, 150, 150], lineWidth: 0.2 },
      headStyles: { fillColor: empresa.cor, textColor: [255, 255, 255], fontStyle: "bold" },
      columnStyles: { 1: { cellWidth: 12 }, 2: { cellWidth: 12 }, 3: { cellWidth: 55 } },
      // páginas de continuação também levam o nome do checklist
      didDrawPage: () => {
        if (doc.getCurrentPageInfo().pageNumber > primeiraPagina) cabecalho(modelo.nome || "");
      },
    });

    let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
    if (y > pageHeight - 30) {
      doc.addPage();
      cabecalho(modelo.nome || "");
      y = 55;
    }
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(45, 45, 45);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);
    doc.line(margin, y, margin + 75, y);
    doc.line(pageWidth - margin - 75, y, pageWidth - margin, y);
    doc.text("Responsável", margin + 37.5, y + 5, { align: "center" });
    doc.text("Motorista / Operador", pageWidth - margin - 37.5, y + 5, { align: "center" });
  });

  const total = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= total; pagina++) {
    doc.setPage(pagina);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(90, 90, 90);
    doc.text(empresa.nome, pageWidth / 2, pageHeight - 18, { align: "center" });
    doc.text(empresa.documento, pageWidth / 2, pageHeight - 14, { align: "center" });
    doc.text(empresa.contato, pageWidth / 2, pageHeight - 10, { align: "center" });
    doc.text(`Pág. ${pagina} de ${total}`, pageWidth - margin, pageHeight - 4, { align: "right" });
  }

  const sufixo = modelos.length === 1 ? String(modelos[0].nome ?? "").replace(/[^\p{L}\p{N}]+/gu, "-") : `${modelos.length}-modelos`;
  entregarPdf(doc, `Checklist-${sufixo}.pdf`);
}
