"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, FileText, Menu, Minus, Plus, Search, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AJUDA_COMECE_POR, AJUDA_RELACIONADOS, AJUDA_TOPICOS, type AjudaMidia, type AjudaTopico } from "@/lib/ajuda-conteudo";

const WHATSAPP = "https://wa.me/553134001226";
const EMAIL = "contato@sistavra.com.br";

const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Endereço da ajuda: "#topico" ou "#topico/2" (2 = pergunta aberta). Vazio = início. */
function lerHash() {
  const [id, j] = (typeof window === "undefined" ? "" : window.location.hash.slice(1)).split("/");
  const topico = AJUDA_TOPICOS.find((t) => t.id === id);
  const pergunta = topico && j !== undefined && /^\d+$/.test(j) && topico.q[Number(j)] ? Number(j) : -1;
  return { topico: topico ?? null, pergunta };
}

export function Ajuda() {
  const [menuAberto, setMenuAberto] = useState(false);
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);
  const [busca, setBusca] = useState("");
  const [local, setLocal] = useState<{ topico: AjudaTopico | null; pergunta: number }>({ topico: null, pergunta: -1 });
  const [ampliada, setAmpliada] = useState<AjudaMidia | null>(null);
  const [zoom, setZoom] = useState(1);
  const topoRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ler = () => {
      setLocal(lerHash());
      window.scrollTo(0, 0);
      topoRef.current?.focus({ preventScroll: true });
    };
    ler();
    window.addEventListener("hashchange", ler);
    return () => window.removeEventListener("hashchange", ler);
  }, []);

  const ir = (id: string, j = -1) => {
    window.location.hash = id ? `#${id}${j < 0 ? "" : `/${j}`}` : "";
    if (!id) history.replaceState(null, "", window.location.pathname);
    setLocal(lerHash());
    setMenuAberto(false);
  };

  const { topico, pergunta } = local;
  const termo = normalizar(busca.trim());
  const confere = (texto: string) => termo.split(/\s+/).every((p) => normalizar(texto).includes(p));

  /** Tópicos que aparecem no menu da ajuda (com as perguntas que batem na busca). */
  const lista = useMemo(() => {
    const saida: { topico: AjudaTopico; perguntas: { q: AjudaTopico["q"][number]; j: number }[] }[] = [];
    for (const t of AJUDA_TOPICOS) {
      const bateTopico = !termo || confere(`${t.g} ${t.t} ${t.b}`);
      const perguntas = t.q.map((q, j) => ({ q, j })).filter(({ q }) => !termo || confere(`${t.g} ${t.t} ${q.t} ${q.b}`));
      if (bateTopico || perguntas.length) saida.push({ topico: t, perguntas: bateTopico ? t.q.map((q, j) => ({ q, j })) : perguntas });
    }
    return saida;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termo]);
  const total = lista.reduce((n, i) => n + i.perguntas.length, 0);

  let ultimoGrupo = "";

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
              <h1 className="text-lg font-bold leading-tight">Central de Ajuda</h1>
              <p className="text-xs text-muted-foreground">Guia de utilização • V03</p>
            </div>
          </div>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium hover:bg-muted">
            Suporte <ExternalLink className="ml-1 inline h-3.5 w-3.5" />
          </a>
        </header>

        <main className="mx-auto grid w-full max-w-7xl gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]">
          <aside className="h-fit rounded-xl border border-border bg-card p-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
            <label htmlFor="ajuda-busca" className="text-sm font-semibold">Pesquisar na ajuda</label>
            <div className="relative mt-2">
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="ajuda-busca" type="search" placeholder="Ex.: revisão, romaneio, medição" value={busca} onChange={(e) => setBusca(e.target.value)} className="pl-8" />
            </div>
            <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">{total} procedimentos encontrados</p>
            <nav aria-label="Módulos" className="mt-3 max-h-[40vh] overflow-y-auto lg:max-h-none">
              <button type="button" onClick={() => ir("")} className={`block w-full rounded-md px-2.5 py-2 text-left text-sm hover:bg-primary/10 ${!topico ? "bg-primary/10 font-semibold text-primary" : ""}`}>
                Início • Conheça o iLoca
              </button>
              {lista.map(({ topico: t, perguntas }) => {
                const cabecalho = t.g !== ultimoGrupo;
                ultimoGrupo = t.g;
                const ativo = topico?.id === t.id;
                return (
                  <div key={t.id}>
                    {cabecalho && <h4 className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{t.g}</h4>}
                    <button type="button" onClick={() => ir(t.id)} className={`block w-full rounded-md px-2.5 py-2 text-left text-sm hover:bg-primary/10 ${ativo && pergunta < 0 ? "bg-primary/10 font-semibold text-primary" : ""}`}>
                      {t.t}
                    </button>
                    {(ativo || termo) &&
                      perguntas.map(({ q, j }) => (
                        <button key={j} type="button" onClick={() => ir(t.id, j)} className={`ml-3 block w-[calc(100%-0.75rem)] rounded-md border-l-2 border-primary px-3 py-1.5 text-left text-[13px] hover:bg-primary/10 ${ativo && pergunta === j ? "bg-primary/10 font-semibold text-primary" : ""}`}>
                          {q.t}
                        </button>
                      ))}
                  </div>
                );
              })}
            </nav>
          </aside>

          <article ref={topoRef} tabIndex={-1} className="min-h-[70vh] rounded-xl border border-border bg-card p-5 outline-none sm:p-8">
            {!topico ? (
              <Inicio onIr={ir} />
            ) : (
              <Topico topico={topico} pergunta={pergunta} onIr={ir} onAmpliar={(m) => { setZoom(1); setAmpliada(m); }} />
            )}
          </article>
        </main>

        <footer className="px-4 pb-8 text-center text-xs text-muted-foreground">
          iLoca • Sistavra | <a className="underline" href={`mailto:${EMAIL}`}>{EMAIL}</a> | Conteúdo em evolução contínua.
        </footer>
      </div>

      {ampliada && (
        <div role="dialog" aria-modal="true" aria-label={ampliada.caption} className="fixed inset-0 z-[60] flex flex-col bg-[#111c2e] p-3 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="icon" variant="secondary" aria-label="Reduzir" onClick={() => setZoom((z) => Math.max(0.5, z / 1.35))}><Minus className="h-4 w-4" /></Button>
            <Button type="button" size="icon" variant="secondary" aria-label="Ampliar" onClick={() => setZoom((z) => Math.min(5, z * 1.35))}><Plus className="h-4 w-4" /></Button>
            <Button type="button" variant="secondary" onClick={() => setZoom(1)}>Ajustar à tela</Button>
            <a href={ampliada.src} target="_blank" rel="noopener noreferrer" className="rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">Abrir imagem</a>
            <Button type="button" variant="secondary" className="ml-auto" onClick={() => setAmpliada(null)}>Fechar <X className="ml-1 h-4 w-4" /></Button>
          </div>
          <div className="mt-3 flex-1 overflow-auto bg-black/60 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ampliada.src} alt={ampliada.caption} style={{ width: `${zoom * 100}%`, maxWidth: "none" }} className="mx-auto block h-auto" />
          </div>
          <p className="mt-2 text-xs">{ampliada.caption}</p>
        </div>
      )}
    </div>
  );
}

function Inicio({ onIr }: { onIr: (id: string) => void }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">Primeiros passos</p>
      <h2 className="text-3xl font-bold leading-tight">O iLoca trabalha junto com você</h2>
      <p className="max-w-[95ch] text-sm leading-relaxed">
        Idealizado por quem conhece os desafios de uma locadora, o iLoca foi desenvolvido para simplificar a gestão, reduzir a carga operacional e auxiliar o empresário no dia a dia. Seja com 5, 10, 50 ou 100 equipamentos, um único usuário ou uma equipe, você pode começar pelos controles essenciais e ampliar a utilização conforme sua realidade.
      </p>
      <p className="max-w-[95ch] text-sm leading-relaxed">
        Você não precisa cadastrar tudo para começar. Pode gerar medições sem contrato, registrar manutenções sem almoxarifado e informar clientes ou parceiros manualmente. Quanto mais informações corretas e atualizadas, mais o sistema poderá organizar, calcular, integrar, alertar e orientar sua rotina.
      </p>
      <div className="border-l-4 border-primary bg-primary/5 p-4 text-sm">Você alimenta as informações. O iLoca organiza, calcula, acompanha e auxilia você na gestão.</div>
      <h3 className="pt-2 text-xl font-semibold">Comece por uma funcionalidade</h3>
      <div className="flex flex-wrap gap-2">
        {AJUDA_COMECE_POR.map((i) => AJUDA_TOPICOS[i]).filter(Boolean).map((t) => (
          <button key={t.id} type="button" onClick={() => onIr(t.id)} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">{t.t}</button>
        ))}
      </div>
      <h3 className="pt-2 text-xl font-semibold">Tecnologia de alto nível por um preço acessível</h3>
      <p className="max-w-[95ch] text-sm leading-relaxed">
        O iLoca está em sua primeira fase de disponibilização ao mercado, com 30 dias gratuitos para demonstração e avaliação. Somos uma empresa jovem e queremos evoluir continuamente com as sugestões dos usuários, oferecendo recursos avançados de gestão por um preço acessível.
      </p>
      <h3 className="pt-2 text-xl font-semibold">Cresça com o iLoca e ajude-nos a crescer</h3>
      <p className="max-w-[95ch] text-sm leading-relaxed">
        Se você acredita em nossa proposta, indique o iLoca a amigos e profissionais do ramo de locação. Cada indicação contribui para manter e melhorar o sistema, investir em tecnologia e suporte e oferecer mais recursos aos usuários. Envie também suas críticas, dúvidas e sugestões.
      </p>
      <p className="text-sm">
        <a className="font-medium text-primary underline" href={WHATSAPP} target="_blank" rel="noopener noreferrer">WhatsApp (31) 3400-1226</a>
      </p>
      <p className="text-sm">E-mail: {EMAIL}</p>
    </div>
  );
}

function Topico({ topico, pergunta, onIr, onAmpliar }: { topico: AjudaTopico; pergunta: number; onIr: (id: string, j?: number) => void; onAmpliar: (m: AjudaMidia) => void }) {
  const relacionados = (AJUDA_RELACIONADOS[topico.id] ?? []).map((i) => AJUDA_TOPICOS[i]).filter(Boolean);
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">{topico.g} / {topico.t}</p>
      <h2 className="text-3xl font-bold leading-tight">{pergunta < 0 ? topico.t : topico.q[pergunta].t}</h2>
      {pergunta >= 0 && (
        <button type="button" onClick={() => onIr(topico.id)} className="text-sm text-primary underline">← Visão geral da funcionalidade</button>
      )}
      <h3 className="pt-2 text-xl font-semibold">Como funciona</h3>
      <p className="max-w-[95ch] text-sm leading-relaxed">{pergunta < 0 ? topico.b : topico.q[pergunta].b}</p>

      {topico.media.length > 0 && (
        <>
          <h3 className="pt-2 text-xl font-semibold">Telas e documentos de referência</h3>
          {topico.media.map((m) => (
            <figure key={m.src} className="my-4">
              <button type="button" aria-label={`Ampliar ${m.caption}`} onClick={() => onAmpliar(m)} className="block w-full cursor-zoom-in rounded-lg border border-border bg-muted/40 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.src} alt={m.caption} loading="lazy" className="mx-auto block h-auto w-full max-w-[1200px] rounded" />
              </button>
              <figcaption className="mt-2 text-xs text-muted-foreground">{m.caption} Clique para ampliar.</figcaption>
            </figure>
          ))}
        </>
      )}

      {topico.docs.length > 0 && (
        <>
          <h3 className="pt-2 text-xl font-semibold">Documentos de exemplo</h3>
          {topico.docs.map((d) => (
            <p key={d.src} className="text-sm">
              <a href={d.src} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-primary underline">
                <FileText className="h-4 w-4" />{d.caption} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </p>
          ))}
        </>
      )}

      <h3 className="pt-2 text-xl font-semibold">Perguntas e procedimentos</h3>
      <div className="space-y-2">
        {topico.q.map((q, j) => (
          <button key={j} type="button" onClick={() => onIr(topico.id, j)} className={`block w-full rounded-lg border border-border px-4 py-3 text-left text-sm hover:bg-primary/10 ${pergunta === j ? "bg-primary/10 font-semibold" : "bg-muted/30"}`}>
            {q.t}
          </button>
        ))}
      </div>

      {relacionados.length > 0 && (
        <>
          <h3 className="pt-2 text-xl font-semibold">Módulos relacionados</h3>
          <div className="flex flex-wrap gap-2">
            {relacionados.map((t) => (
              <button key={t.id} type="button" onClick={() => onIr(t.id)} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">{t.t}</button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
