import { NextRequest, NextResponse } from "next/server";

/**
 * Ponte (BFF) entre o navegador e o gateway do back-end.
 *
 * - O navegador chama sempre /api/... (mesma origem) e o token JWT fica num cookie HttpOnly:
 *   o JavaScript da página nunca enxerga o token.
 * - Aqui o cookie vira o cabeçalho `Authorization: Bearer <token>` esperado pelo gateway.
 * - No login, o token devolvido pelo back-end é guardado no cookie; no logout (ou ao expirar) o cookie é removido.
 */

const API_URL = (process.env.API_URL ?? "http://localhost:8080").replace(/\/$/, "");
const COOKIE = "mh3_token";
/**
 * Marcador de "já esteve logado" (sem dados sensíveis). O cookie do token some sozinho à meia-noite;
 * com este marcador o site distingue "sessão venceu" de "nunca entrou" e leva ao login com o aviso certo.
 */
const MARCADOR = "mh3_ativa";
const MARCADOR_SEGUNDOS = 60 * 60 * 24 * 7;

/** Segundos até o `exp` do JWT (a sessão vale 1 hora; o cookie some junto com o token). */
function segundosAteExpirar(token: string) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(Buffer.from(payload, "base64").toString("utf8")) as { exp?: number };
    if (typeof exp === "number") return Math.max(1, Math.floor(exp - Date.now() / 1000));
  } catch {
    /* token ilegível: usa o limite abaixo */
  }
  return 60 * 60; // limite de segurança se o exp não puder ser lido
}

type Contexto = { params: Promise<{ path: string[] }> };

async function encaminhar(request: NextRequest, { params }: Contexto) {
  const { path } = await params;
  const rota = path.join("/");
  const destino = `${API_URL}/api/${rota}${request.nextUrl.search}`;

  const headers = new Headers({ accept: request.headers.get("accept") ?? "application/json" });
  const tipo = request.headers.get("content-type");
  if (tipo) headers.set("content-type", tipo);
  // senha digitada na confirmação de exclusão (conferida pelo gateway)
  const confirmacao = request.headers.get("x-confirmacao-senha");
  if (confirmacao) headers.set("x-confirmacao-senha", confirmacao);
  const ip = request.headers.get("x-forwarded-for");
  if (ip) headers.set("x-forwarded-for", ip);

  // Nunca repassa o Authorization vindo do navegador: só vale o token do cookie.
  const token = request.cookies.get(COOKIE)?.value;
  const ehLogin = rota === "auth/login";
  if (token && !ehLogin) headers.set("authorization", `Bearer ${token}`);

  const temCorpo = request.method !== "GET" && request.method !== "HEAD";
  let resposta: Response;
  try {
    resposta = await fetch(destino, {
      method: request.method,
      headers,
      body: temCorpo ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    if (rota === "auth/logout") {
      // mesmo com o back-end fora do ar, o token é descartado do navegador
      const saida = NextResponse.json({ message: "Sessão encerrada." });
      saida.cookies.delete(COOKIE);
      saida.cookies.delete(MARCADOR);
      return saida;
    }
    return NextResponse.json(
      { error: "Back-end indisponível. Verifique se o gateway está no ar (API_URL)." },
      { status: 502 },
    );
  }

  const corpo = await resposta.text();
  const saida = new NextResponse(corpo || null, {
    status: resposta.status,
    headers: { "content-type": resposta.headers.get("content-type") ?? "application/json" },
  });

  if (ehLogin && resposta.ok) {
    try {
      const dados = JSON.parse(corpo);
      if (typeof dados?.token === "string") {
        saida.cookies.set({
          name: COOKIE,
          value: dados.token,
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: segundosAteExpirar(dados.token),
        });
        saida.cookies.set({
          name: MARCADOR,
          value: "1",
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: MARCADOR_SEGUNDOS,
        });
        // O token não volta para o JavaScript; o front só precisa saber que o login deu certo.
        const { token: _omitido, ...semToken } = dados;
        return withCookies(saida, JSON.stringify({ ...semToken, token: "sessao" }), resposta.status);
      }
    } catch {
      /* resposta inesperada: devolve como veio */
    }
  }

  if (rota === "auth/logout") {
    // saída voluntária: apaga tudo, então o site volta ao estado de visitante (sem aviso de sessão vencida)
    saida.cookies.delete(COOKIE);
    saida.cookies.delete(MARCADOR);
  } else if (resposta.status === 401 && !ehLogin) {
    saida.cookies.delete(COOKIE); // vencida/inválida: mantém o marcador para avisar no próximo acesso
  }
  return saida;
}

/** Recria a resposta com outro corpo preservando os cookies já definidos. */
function withCookies(base: NextResponse, corpo: string, status: number) {
  const nova = new NextResponse(corpo, { status, headers: { "content-type": "application/json" } });
  base.cookies.getAll().forEach((c) => nova.cookies.set(c));
  return nova;
}

export const GET = encaminhar;
export const POST = encaminhar;
export const PUT = encaminhar;
export const PATCH = encaminhar;
export const DELETE = encaminhar;
