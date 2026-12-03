"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";

/** Moldura das telas de Consultas. */
export function PaginaConsultas({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [recolhida, setRecolhida] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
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
          </div>
        </div>
      )}
      <div className={`min-h-screen transition-[padding-left] duration-300 ${recolhida ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center gap-3 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <button type="button" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold sm:text-2xl">{titulo}</h1>
        </header>
        <main className="mx-auto w-full max-w-5xl space-y-6 p-4 sm:p-6 lg:p-9">{children}</main>
      </div>
    </div>
  );
}
