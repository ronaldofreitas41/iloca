import type jsPDF from "jspdf";
import { aplicarMarcaPdf } from "@/lib/pdf/marca";

/** "baixar" salva o arquivo na pasta Downloads; "arquivo" devolve o PDF para ser compartilhado (WhatsApp). */
export type EntregaPdf = "baixar" | "arquivo";

export function entregarPdf(doc: jsPDF, nome: string, modo: EntregaPdf = "baixar"): File | undefined {
  // Todo PDF sai com a marca d'água e a assinatura "Powered by iloca".
  aplicarMarcaPdf(doc);
  if (modo === "arquivo") {
    return new File([doc.output("blob")], nome, { type: "application/pdf" });
  }
  doc.save(nome);
  return undefined;
}
