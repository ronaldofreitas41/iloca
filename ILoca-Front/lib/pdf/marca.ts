import type jsPDF from "jspdf";
import { LOGO_PDF, LOGO_PDF_PROPORCAO } from "@/lib/pdf/marca-dados";

/** A tipagem do jsPDF não declara o construtor de GState (transparência), que existe em tempo de execução. */
type ComGState = jsPDF & { GState: new (parametros: { opacity: number }) => unknown };
const opacidade = (doc: jsPDF, valor: number) =>
  new (doc as ComGState).GState({ opacity: valor }) as Parameters<jsPDF["setGState"]>[0];

/**
 * Identidade do sistema em todo PDF gerado:
 * - marca d'água: logotipo grande e bem clarinho, no centro de cada página;
 * - assinatura no canto inferior direito: "Powered by" + logotipo da iloca.
 *
 * É aplicada em entregarPdf(), o único ponto por onde os PDFs saem (baixar ou compartilhar),
 * sempre por último, com o documento já montado, para não interferir no layout de cada modelo.
 */
export function aplicarMarcaPdf(doc: jsPDF) {
  const paginas = doc.getNumberOfPages();
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i);
    const largura = doc.internal.pageSize.getWidth();
    const altura = doc.internal.pageSize.getHeight();

    // Marca d'água (não atrapalha a leitura: ~6% de opacidade).
    const larg = Math.min(largura, altura) * 0.68;
    const alt = larg / LOGO_PDF_PROPORCAO;
    doc.saveGraphicsState();
    doc.setGState(opacidade(doc, 0.06));
    doc.addImage(LOGO_PDF, "PNG", (largura - larg) / 2, (altura - alt) / 2, larg, alt, undefined, "FAST");
    doc.restoreGraphicsState();

    // Assinatura: "Powered by" + logotipo, no rodapé à direita, sobre um fundo branco discreto (legível em qualquer rodapé).
    const logoAlt = 3.6;
    const logoLarg = logoAlt * LOGO_PDF_PROPORCAO;
    const margem = 8;
    const baseline = altura - 4.2;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    const texto = "Powered by";
    const larguraTexto = doc.getTextWidth(texto);
    const xLogo = largura - margem - logoLarg;
    const xTexto = xLogo - 1.6 - larguraTexto;

    doc.saveGraphicsState();
    doc.setGState(opacidade(doc, 0.92));
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(xTexto - 1.6, baseline - 4, larguraTexto + logoLarg + 5.4, 5.4, 1.2, 1.2, "F");
    doc.restoreGraphicsState();

    doc.setTextColor(100, 110, 125);
    doc.text(texto, xTexto, baseline);
    doc.addImage(LOGO_PDF, "PNG", xLogo, baseline - logoAlt + 0.5, logoLarg, logoAlt, undefined, "FAST");
  }
}
