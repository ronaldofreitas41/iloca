"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { usuarioDaApi } from "@/lib/sessao";
import type { UsuarioApi } from "@/lib/types";

const PUBLICAS = ["/", "/login"];

function irParaLogin() {
  try {
    sessionStorage.removeItem("mh3_token");
    sessionStorage.removeItem("mh3_usuario");
    sessionStorage.removeItem(CHAVE_EXPIRA);
  } catch {
    /* sem sessionStorage */
  }
  if (PUBLICAS.includes(window.location.pathname)) return;
  const destino = window.location.pathname + window.location.search;
  window.location.assign(`/login?sessao=expirada&redirect=${encodeURIComponent(destino)}`);
}

const CHAVE_EXPIRA = "mh3_expira";

function expiraEm(): number | null {
  try {
    const v = Number(sessionStorage.getItem(CHAVE_EXPIRA));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

/**
 * Mantém a sessão coerente no navegador:
 * - qualquer chamada /api que volte 401 (sessão expirada) leva ao login;
 * - a sessão dura 1 hora: ao vencer (ou no próximo clique depois de vencida) a tela volta para o login;
 * - ao abrir uma aba nova com sessão válida (o sessionStorage é por aba), restaura os dados do usuário.
 */
/** Após o login, guarda quando a sessão vence (vem em expiresAt). */
function guardarExpiracao(alvo: Parameters<typeof fetch>[0], resposta: Response) {
  try {
    const url = typeof alvo === "string" ? alvo : alvo instanceof URL ? alvo.pathname : alvo.url;
    if (!resposta.ok || !url.includes("/api/auth/login")) return;
    void resposta.clone().json().then((d: { expiresAt?: string }) => {
      const t = d?.expiresAt ? Date.parse(d.expiresAt) : NaN;
      if (Number.isFinite(t)) sessionStorage.setItem(CHAVE_EXPIRA, String(t));
    }).catch(() => undefined);
  } catch {
    /* ignora */
  }
}

export function SessaoGuard() {
  const pathname = usePathname();

  // 401 em qualquer chamada de dados => login.
  useEffect(() => {
    const original = window.fetch;
    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const resposta = await original(...args);
      guardarExpiracao(args[0], resposta);
      if (resposta.status === 401) {
        const alvo = args[0];
        const url = typeof alvo === "string" ? alvo : alvo instanceof URL ? alvo.pathname : alvo.url;
        const ehApi = url.startsWith("/api/") || url.includes("/api/");
        if (ehApi && !url.includes("/api/auth/login")) irParaLogin();
      }
      return resposta;
    };
    return () => {
      window.fetch = original;
    };
  }, []);

  // Apresentação aberta numa aba que ainda mostra "logado": confirma se a sessão segue valendo.
  useEffect(() => {
    if (pathname !== "/") return;
    let marcada = false;
    try {
      marcada = Boolean(sessionStorage.getItem("mh3_token"));
    } catch {
      return;
    }
    if (!marcada) return;
    // 401 => o interceptador acima limpa o sessionStorage (e a landing deixa de mostrar "logado").
    fetch("/api/auth/me", { credentials: "include" }).then((r) => {
      if (r.status === 401) window.location.reload();
    }).catch(() => undefined);
  }, [pathname]);

  // Sessão de 1 hora: ao vencer volta para o login; qualquer clique depois de vencida também.
  useEffect(() => {
    if (PUBLICAS.includes(pathname)) return;
    let ultimaChecagem = 0;
    const checar = () => {
      const fim = expiraEm();
      if (fim && Date.now() >= fim) {
        irParaLogin();
        return;
      }
      // sem horário conhecido (aba restaurada): o cookie vencido faz o servidor responder 401 => login
      const agora = Date.now();
      if (agora - ultimaChecagem < 5000) return;
      ultimaChecagem = agora;
      fetch("/api/auth/me", { credentials: "include", semBarra: true }).catch(() => undefined);
    };
    const fim = expiraEm();
    const temporizador = fim ? window.setTimeout(irParaLogin, Math.max(0, fim - Date.now()) + 500) : undefined;
    document.addEventListener("click", checar, true);
    return () => {
      document.removeEventListener("click", checar, true);
      if (temporizador) window.clearTimeout(temporizador);
    };
  }, [pathname]);

  // Aba nova: busca o usuário da sessão e recarrega uma vez para o menu já nascer com as permissões.
  useEffect(() => {
    if (PUBLICAS.includes(pathname)) return;
    let salvo: string | null = null;
    try {
      salvo = sessionStorage.getItem("mh3_usuario");
    } catch {
      return;
    }
    if (salvo) return;

    let ativo = true;
    fetch("/api/auth/me", { credentials: "include" })
      .then((resposta) => (resposta.ok ? resposta.json() : null))
      .then((usuario: UsuarioApi | null) => {
        if (!ativo || !usuario) return;
        const texto = JSON.stringify(usuarioDaApi(usuario));
        sessionStorage.setItem("mh3_usuario", texto);
        sessionStorage.setItem("mh3_token", "sessao");
        if (sessionStorage.getItem("mh3_usuario") === texto) window.location.reload();
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [pathname]);

  return null;
}
