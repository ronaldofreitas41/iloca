import type jsPDF from "jspdf";
import { LOGO_PDF } from "@/lib/pdf/marca-dados";
import { avisoErro } from "@/lib/utils";
import { empresaDoPdf } from "@/lib/pdf/orientacao";
import type { EmpresaOption } from "@/lib/types";

/** CNPJ impresso nos PDFs quando a empresa não tem CNPJ (nem CPF) cadastrado. */
export const CNPJ_PADRAO = "63.364.753/0001-04";

function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const imagem = new Image();
    imagem.onload = () => resolve(imagem);
    imagem.onerror = () => resolve(null);
    imagem.src = src;
  });
}

/** Logo cadastrado na aba Empresas; o da iloca somente quando a empresa não tem logo. */
export async function carregarLogoEmpresa(logo?: string | null) {
  const propria = logo?.startsWith("data:image/") ? await carregarImagem(logo) : null;
  return propria ?? (await carregarImagem(LOGO_PDF));
}

/** Desenha o logo sem distorcer, dentro da caixa informada (alinhado à esquerda e centralizado na altura). */
export function desenharLogo(doc: jsPDF, logo: HTMLImageElement | null, x: number, y: number, larguraMax: number, alturaMax: number) {
  if (!logo) return;
  const escala = Math.min(larguraMax / logo.naturalWidth, alturaMax / logo.naturalHeight);
  const largura = logo.naturalWidth * escala;
  const altura = logo.naturalHeight * escala;
  doc.addImage(logo, "PNG", x, y + (alturaMax - altura) / 2, largura, altura);
}

/** Cabeçalho e rodapé dos PDFs: dados da empresa escolhida no modal; sem escolha, a principal (a primeira da lista). */
export async function carregarEmpresaPdf() {
  const resposta = await fetch("/api/empresas/emitentes", { credentials: "include" }).catch(() => null);
  if (!resposta?.ok) {
    const mensagem = "Não foi possível carregar os dados da empresa para o PDF. Tente novamente.";
    avisoErro(mensagem);
    throw new Error(mensagem);
  }
  const corpo = await resposta.json();
  const lista: EmpresaOption[] = (Array.isArray(corpo) ? corpo : corpo?.data) ?? [];
  const empresa = lista.find((item) => String(item.id) === empresaDoPdf()) ?? lista[0];
  return {
    nome: empresa?.razao_social || empresa?.nome || "",
    documento: [
      empresa?.cpf ? `CPF: ${empresa.cpf}` : "",
      empresa?.cnpj || !empresa?.cpf ? `CNPJ: ${empresa?.cnpj || CNPJ_PADRAO}` : "",
      empresa?.endereco,
      [empresa?.cidade, empresa?.estado].filter(Boolean).join("/"),
    ].filter(Boolean).join(" · "),
    contato: [empresa?.telefone, empresa?.email].filter(Boolean).join(" · "),
    logo: await carregarLogoEmpresa(empresa?.logo),
  };
}
