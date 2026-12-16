import type { OrientacaoHandler, OpcoesModalPdf, OrientacaoPdf } from "@/lib/types";

let orientacaoHandler: OrientacaoHandler | null = null;

const CHAVE_FOTOS = "pdf-fotos";

export function registerOrientacaoPdfHandler(handler: OrientacaoHandler) {
  orientacaoHandler = handler;
  return () => {
    if (orientacaoHandler === handler) orientacaoHandler = null;
  };
}

/** Abre o modal de orientação do PDF. Resolve com a escolha, ou null se o usuário cancelar. */
export function escolherOrientacaoPdf(opcoes?: OpcoesModalPdf): Promise<OrientacaoPdf | null> {
  if (!orientacaoHandler) return Promise.resolve("landscape");
  return new Promise((resolve) => orientacaoHandler?.(resolve, opcoes));
}

const CHAVE_EMPRESA = "pdf-empresa";

/** Empresa escolhida no modal para o nome, documento e logo do PDF ("" = principal). */
export function empresaDoPdf(): string {
  try {
    return window.localStorage.getItem(CHAVE_EMPRESA) ?? "";
  } catch {
    return "";
  }
}

export function definirEmpresaDoPdf(id: string) {
  try {
    window.localStorage.setItem(CHAVE_EMPRESA, id);
  } catch {
    // Sem armazenamento, o PDF sai com a empresa principal.
  }
}

/** Última escolha de "incluir fotos" (padrão: incluir). Os PDFs com fotos consultam este valor ao gerar. */
export function incluirFotosNoPdf(): boolean {
  try {
    return window.localStorage.getItem(CHAVE_FOTOS) !== "nao";
  } catch {
    return true;
  }
}

export function definirIncluirFotosNoPdf(incluir: boolean) {
  try {
    window.localStorage.setItem(CHAVE_FOTOS, incluir ? "sim" : "nao");
  } catch {
    // Sem armazenamento, a escolha só vale para este PDF.
  }
}
