import { useEffect, useState } from "react";
import { planoTemFuncao } from "./planos";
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
  if (m[1] === "pneus" && m[2] !== "editar" && m[2] !== "excluir") {
    return { criar: "pneus:cadastrar", inutilizar: "pneus:inutilizar", romaneio: "pneus:romaneio" }[m[2]] ?? chave;
  }
  return `${m[1]}:${m[2] === "excluir" ? "excluir" : m[2] === "criar" ? "criar" : "editar"}`;
}

/** ADMIN pode tudo na própria empresa; os demais só o que foi concedido em Permissões (inclusive excluir). */
export function usuarioPode(usuario: Usuario | null, chave: string) {
  if (!usuario) return false;
  if (usuario.chavesBloqueadas?.includes(chaveDoServidor(chave))) return false; // fora do plano da empresa
  if (ehAdmin(usuario)) return true;
  const permissoes = normalizarPermissoes(usuario.permissoes);
  return permissoes[chaveDoServidor(chave)] === true;
}

/** Diz se o plano da empresa inclui uma função. Antes de ler a sessão responde não, para nada piscar na tela. */
export function useFuncoesDoPlano() {
  const [bloqueios, setBloqueios] = useState<string[] | null>(null);
  useEffect(() => setBloqueios(usuarioLogado()?.bloqueios ?? []), []);
  return (funcao: string) => bloqueios !== null && planoTemFuncao(bloqueios, funcao);
}
