import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { carregarEmpresaPdf, desenharLogo } from "@/lib/pdf/empresa";
import { entregarPdf } from "@/lib/pdf/entrega";
import { getChecklist, getProducts } from "@/lib/pdf/pdfManutencao";
import { dataCurta, formatarReais, hojeISO } from "@/lib/utils";
import type { ManutencaoPDF, OrientacaoPdf } from "@/lib/types";

/** Relatório com todas as OS recebidas, cada uma completa (dados, KM/horímetro, itens, valores e checklist). */
export async function gerarRelatorioManutencao(lista: ManutencaoPDF[], filtros: string, orientacao: OrientacaoPdf = "landscape") {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: orientacao });
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const largura = pageWidth - margin * 2;
  const limite = pageHeight - 28;
  const empresa = await carregarEmpresaPdf();
  const final = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

  let y = 40;
  let geral = 0;
  const garantirEspaco = (altura: number) => {
    if (y + altura <= limite) return;
    doc.addPage();
    y = 40;
  };
  const texto = (conteudo: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(45, 45, 45);
    for (const linha of doc.splitTextToSize(conteudo, largura) as string[]) {
      garantirEspaco(4);
      doc.text(linha, margin, y);
      y += 4;
    }
  };

  for (const os of lista) {
    const itens = getProducts(os.lancs);
    const total = itens.reduce((soma, i) => soma + i.amount, 0);
    geral += total;
    const tipo = os.tipo === "PREVENTIVA" ? "Plano de Manutenção" : os.tipo || "-";

    garantirEspaco(32); // o cabeçalho da OS não fica sozinho no pé da página
    doc.setFillColor(243, 244, 246);
    doc.rect(margin, y - 4, largura, 6.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...empresa.cor);
    doc.text(`${os.osNum || `OS-${os.id}`} · ${[os.placa, os.eqLbl].filter(Boolean).join(" - ") || "-"}`, margin + 2, y + 0.5);
    y += 7;
    texto(`Tipo: ${tipo}   Status: ${os.status || "-"}   Entrada: ${dataCurta(os.en, "-")}   Saída: ${dataCurta(os.sa, "-")}`);
    texto(`KM: ${os.km ?? "-"}   Horímetro: ${os.hr ?? "-"}   Próxima revisão: ${os.pkm ? `${os.pkm} km` : "-"} / ${os.phr ? `${os.phr} h` : "-"}   Responsável: ${os.resp || "-"}`);
    if (os.ob) texto(`Observações: ${os.ob}`);
    const checklist = getChecklist(os.checklist);
    if (checklist.length) texto(`Checklist: ${checklist.map((c) => `${c.label} (${c.completed ? "feito" : "não feito"})`).join("; ")}`);

    if (itens.length) {
      autoTable(doc, {
        startY: y - 2,
        head: [["Item", "Tipo", "Qtd", "Valor"]],
        body: itens.map((i) => [i.description, i.type, i.quantity, formatarReais(i.amount)]),
        foot: [["", "", "Total da OS", formatarReais(total)]],
        showFoot: "lastPage",
        theme: "grid",
        margin: { top: 36, left: margin, right: margin, bottom: 28 },
        styles: { font: "helvetica", fontSize: 8, cellPadding: 1.6, lineColor: [210, 210, 210], lineWidth: 0.2 },
        headStyles: { fillColor: empresa.cor, textColor: [255, 255, 255], fontStyle: "bold" },
        footStyles: { fillColor: [255, 245, 240], textColor: empresa.cor, fontStyle: "bold" },
        columnStyles: { 1: { cellWidth: 28 }, 2: { cellWidth: 16, halign: "center" }, 3: { cellWidth: 34, halign: "right" } },
      });
      y = final() + 8;
    } else {
      texto("Sem itens lançados.");
      y += 4;
    }
  }

  garantirEspaco(8);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...empresa.cor);
  doc.text(`Total geral (${lista.length} OS): ${formatarReais(geral)}`, pageWidth - margin, y + 2, { align: "right" });

  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    desenharLogo(doc, empresa.logo, margin, 8, 55, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(...empresa.cor);
    doc.text("RELATÓRIO DE MANUTENÇÃO", pageWidth - margin, 17, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(90, 90, 90);
    doc.text(`${filtros} · emitido em ${dataCurta(hojeISO(), "-")}`, pageWidth - margin, 24, { align: "right" });
    doc.setDrawColor(...empresa.cor);
    doc.setLineWidth(0.8);
    doc.line(margin, 31, pageWidth - margin, 31);
    doc.setFontSize(8);
    doc.text(empresa.nome, pageWidth / 2, pageHeight - 18, { align: "center" });
    doc.text(empresa.documento, pageWidth / 2, pageHeight - 14, { align: "center" });
    doc.text(empresa.contato, pageWidth / 2, pageHeight - 10, { align: "center" });
    doc.text(`Pág. ${pagina} de ${paginas}`, pageWidth - margin, pageHeight - 4, { align: "right" });
  }

  entregarPdf(doc, `Relatorio-manutencao-${hojeISO()}.pdf`);
}
