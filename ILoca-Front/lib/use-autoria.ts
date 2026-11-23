"use client";

import { useEffect, useState } from "react";

export type Autoria = {
  registroId: string;
  criadoPor?: string | null;
  criadoEm?: string | null;
  alteradoPor?: string | null;
  alteradoEm?: string | null;
};

/**
 * Quem criou/alterou cada registro de um módulo (vem da trilha de auditoria, definida pelo servidor).
 * `modulo` é a chave de permissão (ex.: "venda_avaria"). Use `recarregar` após salvar.
 */
export function useAutoria(modulo: string, gatilho?: unknown) {
  const [mapa, setMapa] = useState<Record<string, Autoria>>({});

  async function recarregar() {
    try {
      const res = await fetch(`/api/auditoria/autoria?modulo=${encodeURIComponent(modulo)}`, { credentials: "include" });
      if (!res.ok) return;
      const dados = await res.json();
      const lista: Autoria[] = Array.isArray(dados) ? dados : Array.isArray(dados?.data) ? dados.data : [];
      setMapa(Object.fromEntries(lista.map((a) => [String(a.registroId), a])));
    } catch {
      // autoria é informativa: a tela segue funcionando sem ela
    }
  }

  useEffect(() => {
    void recarregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modulo, gatilho]);

  return { autoria: mapa, recarregar };
}
