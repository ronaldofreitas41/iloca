import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { TELA_BLOQUEADA, telaForaDoPlano } from "@/lib/planos";

/**
 * Controle de acesso às páginas.
 *
 * Sem login só existem duas páginas: a apresentação do sistema (/) e o /login. O painel
 * (dashboard) e todas as demais telas exigem sessão válida.
 *
 * Sessão vencida (a sessão vale até 00:00): ao entrar no site, em qualquer página, o visitante é
 * levado automaticamente ao /login com o aviso "sua sessão expirou". Quem nunca entrou, ou saiu
 * pelo botão "Sair", vê a apresentação normalmente.
 *
 * Esta é uma checagem otimista (cookie presente e não expirado). Quem de fato autoriza é o
 * back-end: cada chamada de dados valida a assinatura do JWT e as permissões.
 */

const COOKIE = "mh3_token";
const MARCADOR = "mh3_ativa"; // criado no login, removido no logout (sobrevive ao vencimento do token)

type Claims = { exp?: number; perfil?: string; bloqueios?: string[] };

/** Lê o JWT sem validar a assinatura (a assinatura é validada pelo back-end). */
function lerToken(token: string | undefined): Claims | null {
  if (!token) return null;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)) as Claims;
  } catch {
    return null;
  }
}

function paraLogin(request: NextRequest, { expirada, voltarPara }: { expirada: boolean; voltarPara?: string }) {
  const login = new URL("/login", request.url);
  if (expirada) login.searchParams.set("sessao", "expirada");
  if (voltarPara && voltarPara !== "/") login.searchParams.set("redirect", voltarPara);
  const resposta = NextResponse.redirect(login);
  resposta.cookies.delete(COOKIE);
  resposta.cookies.delete(MARCADOR);
  return resposta;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const claims = lerToken(request.cookies.get(COOKIE)?.value);
  const logado = typeof claims?.exp === "number" && claims.exp * 1000 > Date.now();
  const jaEntrou = Boolean(request.cookies.get(MARCADOR)?.value || request.cookies.get(COOKIE)?.value);
  const sessaoVencida = !logado && jaEntrou;

  if (pathname === "/login") {
    // Quem já tem sessão vai direto para o painel.
    if (logado) return NextResponse.redirect(new URL("/dashboard", request.url));
    const resposta = NextResponse.next();
    // O aviso é mostrado uma vez: limpa os restos da sessão anterior.
    resposta.cookies.delete(COOKIE);
    resposta.cookies.delete(MARCADOR);
    return resposta;
  }

  // Apresentação: pública para visitantes. Sessão vencida => login (com aviso).
  if (pathname === "/") {
    return sessaoVencida ? paraLogin(request, { expirada: true }) : NextResponse.next();
  }

  // Todas as outras páginas (inclusive /dashboard) exigem login.
  if (!logado) {
    return paraLogin(request, { expirada: sessaoVencida, voltarPara: pathname + search });
  }

  // Módulo fora do plano da empresa: nem digitando o endereço a tela abre (e o back-end recusa os dados).
  if (telaForaDoPlano(pathname, claims?.bloqueios)) {
    return NextResponse.redirect(new URL(TELA_BLOQUEADA, request.url));
  }

  // Cadastro de planos: tela exclusiva do SUPER_ADMIN.
  if (/^\/planos(\/|$)/.test(pathname) && claims?.perfil !== "SUPER_ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Páginas protegidas não ficam em cache: o botão "voltar" após o logout não mostra telas.
  const resposta = NextResponse.next();
  resposta.headers.set("Cache-Control", "no-store, max-age=0");
  return resposta;
}

export const config = {
  // Exclui /api (o back-end autoriza cada chamada), arquivos internos do Next e arquivos estáticos (com extensão).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
