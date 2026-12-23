"use client";

import { useState } from "react";
import { Lock, Menu, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";

const WHATSAPP = "https://wa.me/553134001226";

/** Destino de quem abre, pelo menu ou pelo endereço, um módulo que o plano da empresa não inclui. */
export function ModuloBloqueado() {
  const [menuAberto, setMenuAberto] = useState(false);
  const [recolhida, setRecolhida] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        <Sidebar collapsed={recolhida} onCollapsedChange={setRecolhida} />
      </div>
      {menuAberto && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuAberto(false)} />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuAberto(false)} />
            <button type="button" onClick={() => setMenuAberto(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
      <div className={`min-h-screen transition-[padding-left] duration-300 ${recolhida ? "md:pl-18" : "md:pl-65"}`}>
        <button type="button" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" className="m-4 rounded-xl border border-border bg-card p-2 md:hidden">
          <Menu className="h-5 w-5" />
        </button>
        <main className="mx-auto flex max-w-xl flex-col items-center gap-3 px-6 py-24 text-center">
          <Lock className="h-10 w-10 text-primary" />
          <h1 className="text-2xl font-bold">Módulo não incluído no seu plano</h1>
          <p className="text-sm text-muted-foreground">
            O plano contratado pela sua empresa não dá acesso a este módulo. Os dados já lançados continuam guardados.
          </p>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Falar com o suporte
          </a>
        </main>
      </div>
    </div>
  );
}
