"use client";

import { useRef, useState } from "react";
import { ExternalLink, Menu, Play, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { CANAL_YOUTUBE, TUTORIAIS } from "@/lib/tutoriais-conteudo";

export function Tutoriais() {
  const [menuAberto, setMenuAberto] = useState(false);
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);
  const [atual, setAtual] = useState(0);
  // O player do YouTube só é carregado depois do primeiro clique.
  const [tocando, setTocando] = useState(false);
  const playerRef = useRef<HTMLElement>(null);

  const video = TUTORIAIS[atual];

  const assistir = (i: number) => {
    setAtual(i);
    setTocando(true);
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        <Sidebar collapsed={sidebarRecolhida} onCollapsedChange={setSidebarRecolhida} />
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

      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarRecolhida ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-lg font-bold leading-tight">Tutoriais</h1>
              <p className="text-xs text-muted-foreground">Aprenda a usar o iLoca em vídeos curtos</p>
            </div>
          </div>
          <a href={CANAL_YOUTUBE} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">
            Canal no YouTube <ExternalLink className="ml-1 inline h-3.5 w-3.5" />
          </a>
        </header>

        <main className="mx-auto grid w-full max-w-7xl gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
          <section ref={playerRef} aria-label="Vídeo selecionado" className="h-fit scroll-mt-20 lg:sticky lg:top-22">
            <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-black">
              {tocando ? (
                <iframe
                  key={video.id}
                  src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
                  title={video.titulo}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="absolute inset-0 h-full w-full"
                />
              ) : (
                <button type="button" onClick={() => assistir(atual)} aria-label={`Assistir: ${video.titulo}`} className="group absolute inset-0 h-full w-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`} alt="" className="h-full w-full object-cover" />
                  <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform group-hover:scale-105">
                    <Play className="ml-1 h-7 w-7 fill-current" />
                  </span>
                </button>
              )}
            </div>
            <h2 className="mt-4 text-xl font-bold leading-tight">{atual + 1}. {video.titulo}</h2>
            <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-primary underline">
              Assistir no YouTube
            </a>
          </section>

          <nav aria-label="Lista de tutoriais" className="h-fit rounded-xl border border-border bg-card p-2">
            <ol className="space-y-1">
              {TUTORIAIS.map((t, i) => (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => assistir(i)}
                    aria-current={i === atual ? "true" : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-primary/10 ${i === atual ? "bg-primary/10 text-primary" : ""}`}
                  >
                    <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`https://i.ytimg.com/vi/${t.id}/mqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-medium text-white">{t.duracao}</span>
                    </span>
                    <span className="text-sm font-medium leading-snug">{i + 1}. {t.titulo}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </main>
      </div>
    </div>
  );
}
