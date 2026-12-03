import { normalizarPermissoes } from "./utils";
import { ehAdmin } from "./sessao";
import type { Usuario } from "./types";

/** Usuário gravado no sessionStorage no login (null fora do navegador ou sem sessão). */
export function usuarioLogado(): Usuario | null {
  try {
    const bruto = sessionStorage.getItem("mh3_usuario");
    return bruto ? (JSON.parse(bruto) as Usuario) : null;
  } catch {
    return null;
  }
}

/**
 * Chaves antigas por ação (ex.: "pneus-criar", "pneus-excluir") equivalem às do back-end:
 * "modulo:editar" e "modulo:excluir". Só esconde botões: quem decide é sempre o servidor.
 */
function chaveDoServidor(chave: string) {
  const m = chave.match(/^([a-z_]+)-(criar|editar|inutilizar|romaneio|excluir)$/);
  if (!m) return chave;
  return `${m[1]}:${m[2] === "excluir" ? "excluir" : "editar"}`;
}

/** ADMIN pode tudo na própria empresa; os demais só o que foi concedido, e nunca excluem. */
export function usuarioPode(usuario: Usuario | null, chave: string) {
  if (!usuario) return false;
  if (ehAdmin(usuario)) return true;
  if (chaveDoServidor(chave).endsWith(":excluir")) return false; // só o usuário master exclui
  const permissoes = normalizarPermissoes(usuario.permissoes);
  return permissoes[chaveDoServidor(chave)] === true;
}
