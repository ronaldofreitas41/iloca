import type { Permissoes, UsuarioApi, UsuarioSessao } from "@/lib/types";

export const PERFIL_SUPER_ADMIN = "SUPER_ADMIN";
export const PERFIL_ADMIN = "ADMIN";
export const PERFIL_OPERACIONAL = "OPERACIONAL";

export const perfilDe = (usuario: { perfil?: string | null } | null | undefined) =>
  String(usuario?.perfil ?? "").toUpperCase();
export const ehSuperAdmin = (usuario: { perfil?: string | null } | null | undefined) => perfilDe(usuario) === PERFIL_SUPER_ADMIN;
export const ehAdmin = (usuario: { perfil?: string | null } | null | undefined) => perfilDe(usuario) === PERFIL_ADMIN;

/** ["clientes","clientes:editar"] -> { clientes: true, "clientes:editar": true } */
export function permissoesDeLista(lista: unknown): Permissoes {
  if (Array.isArray(lista)) return Object.fromEntries(lista.map((chave) => [String(chave), true]));
  if (lista && typeof lista === "object") return lista as Permissoes;
  if (typeof lista === "string") {
    try {
      return permissoesDeLista(JSON.parse(lista));
    } catch {
      return {};
    }
  }
  return {};
}

/** { clientes: true, "clientes:editar": false } -> ["clientes"] (formato que o back-end aceita). */
export function listaDePermissoes(permissoes: Permissoes): string[] {
  return Object.entries(permissoes)
    .filter(([, concedida]) => concedida === true)
    .map(([chave]) => chave);
}

export function usuarioDaApi(u: UsuarioApi): UsuarioSessao {
  return {
    id: String(u.id),
    nome: u.nome,
    login: u.login,
    perfil: u.perfil,
    empresaId: u.empresa_id ?? null,
    permissoes: permissoesDeLista(u.permissoes),
    senhaProvisoria: u.senha_provisoria === true,
    plano: u.plano ?? null,
    bloqueios: u.bloqueios ?? [],
    chavesBloqueadas: u.chaves_bloqueadas ?? [],
  };
}

/** Evento disparado quando os dados do usuário logado mudam (o menu relê o sessionStorage). */
export const EVENTO_USUARIO = "mh3:usuario";

/** Busca o usuário logado no servidor, atualiza a cópia do navegador e avisa quem a exibe. */
export async function atualizarUsuarioDaSessao() {
  try {
    const resposta = await fetch("/api/auth/me", { credentials: "include" });
    if (!resposta.ok) return;
    const usuario = usuarioDaApi((await resposta.json()) as UsuarioApi);
    sessionStorage.setItem("mh3_usuario", JSON.stringify(usuario));
    window.dispatchEvent(new Event(EVENTO_USUARIO));
  } catch {
    /* sem rede ou sem sessionStorage: mantém os dados atuais */
  }
}

/** Primeira tela de cada perfil depois do login. */
export const telaInicial = (usuario: { perfil?: string | null }) =>
  ehSuperAdmin(usuario) ? "/empresas" : perfilDe(usuario) === PERFIL_OPERACIONAL ? "/pendencias" : "/dashboard";
