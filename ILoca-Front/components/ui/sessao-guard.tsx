"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { usuarioDaApi, type UsuarioApi } from "@/lib/sessao";

const PUBLICAS = ["/", "/login"];

function irParaLogin() {
  try {
    sessionStorage.removeItem("mh3_token");
    sessionStorage.removeItem("mh3_usuario");
  } catch {
    /* sem sessionStorage */
  }
  if (PUBLICAS.includes(window.location.pathname)) return;
  const destino = window.location.pathname + window.location.search;
  window.location.assign(`/login?sessao=expirada&redirect=${encodeURIComponent(destino)}`);
}

/** Milissegundos até a próxima 00:00 no fuso do sistema (mesma regra do back-end: a sessão vale até a meia-noite). */
function msAteMeiaNoite(fuso = "America/Sao_Paulo") {
  const partes = new Intl.DateTimeFormat("en-GB", { timeZone: fuso, hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
  const segundosDoDia = valor("hour") * 3600 + valor("minute") * 60 + valor("second");
  return Math.max(1000, (86400 - segundosDoDia) * 1000);
}

/**
 * Mantém a sessão coerente no navegador:
 * - qualquer chamada /api que volte 401 (sessão expirada) leva ao login;
 * - às 00:00 a sessão termina e a tela volta para o login;
 * - ao abrir uma aba nova com sessão válida (o sessionStorage é por aba), restaura os dados do usuário.
 */
export function SessaoGuard() {
  const pathname = usePathname();

  // 401 em qualquer chamada de dados => login.
  useEffect(() => {
    const original = window.fetch;
    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const resposta = await original(...args);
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

  // Tela aberta atravessando a meia-noite: a sessão acaba às 00:00, volta para o login.
  useEffect(() => {
    if (PUBLICAS.includes(pathname)) return;
    const temporizador = window.setTimeout(irParaLogin, msAteMeiaNoite() + 1500);
    return () => window.clearTimeout(temporizador);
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
