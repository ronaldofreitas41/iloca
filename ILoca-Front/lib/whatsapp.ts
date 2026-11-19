/** Mantém só os dígitos e acrescenta o DDI 55 quando o número parece nacional. */
function normalizarTelefone(telefone?: string | null) {
  const digitos = String(telefone ?? "").replace(/\D/g, "");
  if (digitos.length < 10) return "";
  return digitos.length <= 11 ? `55${digitos}` : digitos;
}

function baixarArquivo(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = url;
  link.download = arquivo.name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Envia o PDF ao servidor e devolve um link público (válido por 30 dias) ou null se não der. */
async function gerarLinkDoPdf(arquivo: File): Promise<string | null> {
  try {
    const resposta = await fetch(`/api/compartilhar?nome=${encodeURIComponent(arquivo.name)}`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/pdf" },
      body: arquivo,
    });
    if (!resposta.ok) return null;
    const dados = await resposta.json();
    return typeof dados?.url === "string" ? dados.url : null;
  } catch {
    return null;
  }
}

/**
 * Compartilha a mensagem (e o PDF, quando houver) pelo WhatsApp.
 * - Celular: usa o compartilhamento do sistema e anexa o PDF direto.
 * - Computador: o WhatsApp Web não aceita anexo por link, então o PDF vai para o servidor e o link
 *   dele segue na mensagem (o destinatário abre/baixa o PDF). Se isso falhar, baixa o PDF para anexar à mão.
 */
export async function compartilharWhatsApp(
  mensagem: string,
  telefone?: string | null,
  arquivo?: File | null,
) {
  const emCelular = typeof navigator !== "undefined" && /android|iphone|ipad|ipod/i.test(navigator.userAgent);
  if (arquivo && emCelular && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], text: mensagem, title: arquivo.name });
      return;
    } catch (erro) {
      if (erro instanceof DOMException && erro.name === "AbortError") return;
    }
  }

  // Abre a aba já no clique para o navegador não bloquear o pop-up durante o envio do PDF.
  const janela = window.open("about:blank", "_blank");
  let texto = mensagem;
  if (arquivo) {
    const link = await gerarLinkDoPdf(arquivo);
    if (link) texto = `${mensagem}\n\n📎 PDF: ${link}`;
    else baixarArquivo(arquivo);
  }
  const url = `https://wa.me/${normalizarTelefone(telefone)}?text=${encodeURIComponent(texto)}`;
  if (janela) janela.location.href = url;
  else window.open(url, "_blank", "noopener,noreferrer");
}
