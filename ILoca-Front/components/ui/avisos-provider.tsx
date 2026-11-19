"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

const PADRAO_ERRO = /n[ãa]o (foi|[ée]|pode|possui|est[áa]|existe|aceita)|erro|falha|inv[áa]lid|informe|selecione|preencha|adicione|falta|obrigat|incorret|expirad|sem permiss|permiss[ãa]o/i;

/**
 * Mostra os avisos do sistema (antes feitos com alert()) como mensagens na própria tela.
 * Os alertas do navegador podem ser bloqueados ("impedir que esta página crie mais caixas de diálogo"),
 * e aí o usuário não vê o motivo de a ação não ter sido concluída.
 */
export function AvisosProvider() {
  useEffect(() => {
    const original = window.alert;
    window.alert = (mensagem?: unknown) => {
      const texto = String(mensagem ?? "");
      if (!texto) return;
      if (PADRAO_ERRO.test(texto)) toast.error(texto, { duration: 10_000 });
      else toast.success(texto, { duration: 6_000 });
    };
    return () => {
      window.alert = original;
    };
  }, []);

  return <Toaster position="top-center" richColors closeButton />;
}
