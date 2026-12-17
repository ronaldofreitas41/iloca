"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowRight, BarChart3, Box, Building2, Check, CheckCircle2, Clock, CreditCard, FileText,
  Menu, MessageCircle, Plus, Receipt, Search, Users, Wrench, X,
} from "lucide-react";
import { Dado, Logo } from "@/components/brand/logo";
import { Contador, Reveal } from "./reveal";

const CONTATO = process.env.NEXT_PUBLIC_WHATSAPP_URL || "https://wa.me/5531998134855";

const SEGMENTOS = ["Veículos", "Máquinas pesadas", "Andaimes e escoramento", "Equipamentos para eventos", "Ferramentas", "Containers e banheiros"];

const PROBLEMAS = [
  { icon: Search, t: "Não sabe onde está cada item", d: "Equipamento que saiu e ninguém lembra para qual obra, com qual cliente, até quando." },
  { icon: Receipt, t: "Contrato e cobrança na mão", d: "Valor calculado em planilha, aditivo esquecido, medição que vira briga com o cliente." },
  { icon: Clock, t: "Devolução atrasada passa batido", d: "O atraso só aparece quando o próximo cliente chega e o item não voltou." },
  { icon: BarChart3, t: "Decisão no escuro", d: "Sem saber a ocupação da frota, a receita por item ou quem está devendo." },
  { icon: Wrench, t: "Manutenção só quando quebra", d: "Revisão sem agenda, item parado sem motivo registrado, custo que some no caixa." },
];

const FUNCOES = [
  { icon: FileText, t: "Contratos", d: "Orçamento, contrato, aditivos, renovação e devolução no mesmo fluxo, com assinatura e PDF." },
  { icon: Box, t: "Frota e equipamentos", d: "Cada item com etiqueta, status em tempo real, histórico de locações e localização." },
  { icon: CreditCard, t: "Financeiro", d: "Contas a receber e a pagar, boletos, Pix e conciliação ligados aos contratos." },
  { icon: Receipt, t: "Faturamento e fiscal", d: "Medições, faturas e notas fiscais geradas a partir do que foi locado." },
  { icon: Wrench, t: "Manutenção", d: "Revisões programadas, ordens de serviço, vistoria de saída e retorno com fotos." },
  { icon: Users, t: "Clientes e comercial", d: "Cadastro, limite de crédito, histórico de cada cliente e funil de propostas." },
  { icon: BarChart3, t: "Indicadores", d: "Ocupação da frota, receita por item, inadimplência e devoluções do dia num painel só." },
  { icon: Building2, t: "Filiais e permissões", d: "Várias lojas na mesma conta, com acesso de cada usuário definido por função." },
];

const SEM = ["Planilhas que não conversam entre si", "Disponibilidade conferida no pátio", "Cobrança calculada na mão", "Atraso descoberto tarde demais", "Informação presa em uma pessoa"];
const COM = ["Contrato, item e cobrança ligados", "Status de cada item em tempo real", "Faturas e medições automáticas", "Alerta de devolução e vencimento", "Histórico completo, acessível de qualquer lugar"];

const AREAS: Record<string, { kicker: string; titulo: string; texto: string; pontos: string[] }> = {
  Comercial: { kicker: "Comercial", titulo: "Do orçamento ao contrato em minutos", texto: "O vendedor vê o que está disponível na hora e transforma a proposta em contrato sem redigitar nada.", pontos: ["Orçamentos com disponibilidade real", "Funil de propostas por vendedor", "Histórico e crédito de cada cliente", "Contrato em PDF com assinatura"] },
  Operação: { kicker: "Operação", titulo: "Saída e retorno sem dor de cabeça", texto: "A equipe de pátio sabe o que sai, o que volta e em que estado, com checklist e fotos no celular.", pontos: ["Romaneio de entrega e retirada", "Vistoria com fotos na saída e no retorno", "Agenda de devoluções do dia", "Mobilização e logística de obra"] },
  Financeiro: { kicker: "Financeiro", titulo: "Cobrança que nasce do contrato", texto: "Receitas e despesas ligadas ao que foi locado, sem conferir três planilhas no fim do mês.", pontos: ["Contas a receber e a pagar", "Medições e faturas automáticas", "Alerta de contas vencidas", "Fluxo de caixa por período"] },
  Manutenção: { kicker: "Manutenção", titulo: "Item parado com motivo e prazo", texto: "Revisões programadas e ordens de serviço evitam surpresa e mostram o custo real de cada item.", pontos: ["Revisões por tempo ou uso", "Ordens de serviço e peças", "Controle de pneus e seguros", "Custo de manutenção por item"] },
  Gestão: { kicker: "Gestão", titulo: "Decisão com número, não com palpite", texto: "Ocupação, receita e inadimplência na primeira tela, por filial ou da locadora inteira.", pontos: ["Painel com os números do dia", "Receita por item e por cliente", "Permissões por função", "Auditoria de quem fez o quê"] },
};

const PASSOS = [
  { n: "01", t: "Conversa", d: "Entendemos como sua locadora funciona e mostramos o iloca com o seu tipo de item." },
  { n: "02", t: "Implantação", d: "Importamos clientes, itens e contratos das suas planilhas e configuramos filiais e usuários." },
  { n: "03", t: "Operação", d: "Treinamento da equipe e suporte direto pelo WhatsApp enquanto vocês pegam o ritmo." },
];

const FAQ = [
  { p: "Uso planilha hoje. O iloca não vai ser complicado demais?", r: "Não. A tela inicial mostra só o que importa no dia, e a implantação inclui importar suas planilhas e treinar a equipe." },
  { p: "Serve para o que eu alugo?", r: "Foi feito para locadoras de veículos, máquinas, andaimes, equipamentos para eventos, ferramentas, containers e similares. Cada item tem seus próprios campos e regras de locação." },
  { p: "Preciso instalar alguma coisa?", r: "Não. O iloca roda no navegador, no computador ou no celular, e você acessa de qualquer lugar." },
  { p: "Tenho mais de uma loja. Funciona?", r: "Sim. Várias filiais na mesma conta, com o acesso de cada usuário definido por função e por loja." },
  { p: "Quanto custa?", r: "Planos a partir de R$ 300,00 por mês, conforme o número de usuários (veja a seção Planos e preços). Para operações maiores, montamos um orçamento personalizado, sem compromisso." },
];

/** Planos por número de usuários. Para mudar valores ou faixas, basta editar esta lista. */
const PLANOS: { usuarios: string; preco: string }[] = [
  { usuarios: "Até 2 usuários", preco: "R$ 300,00" },
  { usuarios: "Até 4 usuários", preco: "R$ 500,00" },
  { usuarios: "Até 10 usuários", preco: "R$ 1.000,00" },
];

function Botao({ href, children, variante = "primario" }: { href: string; children: ReactNode; variante?: "primario" | "claro" | "escuro" }) {
  const base = "group relative inline-flex h-11 items-center justify-center gap-2 overflow-hidden rounded-lg px-5 text-sm font-semibold transition active:scale-[.97]";
  const cls = {
    primario: "bg-primary text-white shadow-lg shadow-brand/25 hover:-translate-y-0.5 hover:shadow-brand/40",
    claro: "border border-input bg-white text-navy hover:-translate-y-0.5 hover:border-navy",
    escuro: "border border-white/25 text-white hover:bg-white/10",
  }[variante];
  return (
    <a href={href} className={`${base} ${cls}`}>
      {variante === "primario" && <span className="il-shine-btn pointer-events-none absolute inset-0" />}
      <span className="relative flex items-center gap-2">{children}</span>
    </a>
  );
}

function Titulo({ kicker, children, sub }: { kicker: string; children: ReactNode; sub?: string }) {
  return (
    <Reveal>
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{kicker}</p>
      <h2 className="max-w-2xl text-3xl font-bold leading-tight tracking-tight text-navy sm:text-4xl">{children}</h2>
      {sub && <p className="mt-4 max-w-xl text-base text-muted-foreground">{sub}</p>}
    </Reveal>
  );
}

const BARRAS = [38, 55, 44, 66, 52, 72, 92];
const MESES = ["mai", "jun", "jul", "ago", "set", "out", "nov"];
const KPIS: [string, number, string][] = [["A receber", 48920, "R$ "], ["Itens disponíveis", 23, ""], ["Receita do mês", 61480, "R$ "]];

function Mockup() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-brand/25 via-brand/5 to-transparent blur-2xl" />
      <div className="il-float overflow-hidden rounded-2xl border border-border bg-white shadow-2xl shadow-navy/15" style={{ "--r": "0deg" } as CSSProperties}>
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/60 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-navy/15" /><span className="h-2.5 w-2.5 rounded-full bg-navy/15" /><span className="h-2.5 w-2.5 rounded-full bg-navy/15" />
          <span className="mx-auto rounded-md bg-white px-3 py-0.5 text-[10px] text-muted-foreground">app.iloca.com.br</span>
        </div>
        <div className="flex">
          <div className="hidden w-24 shrink-0 border-r border-border p-3 sm:block">
            <Logo className="h-4" color="var(--foreground)" />
            <div className="mt-4 space-y-2">
              <div className="h-2 rounded bg-brand/60" />
              {[60, 80, 50, 70].map((w, i) => <div key={i} className="h-2 rounded bg-navy/10" style={{ width: `${w}%` }} />)}
            </div>
          </div>
          <div className="min-w-0 flex-1 p-4">
            <p className="text-[9px] font-bold uppercase tracking-wider text-primary">Resumo da operação</p>
            <p className="mb-3 text-lg font-bold text-navy">Visão geral</p>
            <div className="grid grid-cols-3 gap-2">
              {KPIS.map(([l, v, p]) => (
                <div key={l} className="rounded-lg border border-border p-2.5">
                  <p className="text-[9px] text-muted-foreground">{l}</p>
                  <p className="text-sm font-extrabold text-navy sm:text-base"><Contador ate={v} prefixo={p} /></p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex h-28 items-end gap-2 rounded-lg border border-border p-3">
              {BARRAS.map((h, i) => (
                <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <div className="il-bar w-full rounded-t-sm" style={{ height: `${h}%`, animationDelay: `${400 + i * 110}ms`, background: i === 6 ? "#f2531b" : "#f9b9a0" }} />
                  <span className="text-[8px] text-muted-foreground">{MESES[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="il-pop absolute -bottom-5 -left-3 flex items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 shadow-xl sm:-left-8" style={{ animationDelay: "1.4s" }}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><Check className="h-4 w-4" /></span>
        <div><p className="text-xs font-bold text-navy">Contrato #1042 criado</p><p className="text-[10px] text-muted-foreground">Retirada hoje, 09:30</p></div>
      </div>
    </div>
  );
}

export function Landing() {
  const [menu, setMenu] = useState(false);
  const [rolou, setRolou] = useState(false);
  const [logado, setLogado] = useState(false);
  const [area, setArea] = useState("Comercial");
  const [faq, setFaq] = useState<number | null>(0);

  useEffect(() => {
    const onScroll = () => setRolou(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    try {
      setLogado(Boolean(sessionStorage.getItem("mh3_token")));
    } catch {
      /* sem sessionStorage */
    }
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [["Funcionalidades", "#funcionalidades"], ["Diferenciais", "#diferenciais"], ["Áreas", "#areas"], ["Preços", "#precos"], ["Perguntas", "#perguntas"]];
  const entrar = logado ? { href: "/dashboard", txt: "Abrir painel" } : { href: "/login", txt: "Entrar" };
  const a = AREAS[area];

  return (
    <div className="il-landing min-h-screen overflow-x-hidden bg-white text-navy">
      {/* NAV */}
      <header className={`fixed inset-x-0 top-0 z-50 transition-all ${rolou || menu ? "border-b border-border bg-white/85 shadow-sm backdrop-blur-lg" : "bg-transparent"}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <a href="#topo" aria-label="iloca"><Logo className="h-7" color="var(--foreground)" /></a>
          <nav className="hidden items-center gap-7 md:flex">
            {links.map(([t, h]) => <a key={h} href={h} className="text-sm font-medium text-muted-foreground transition hover:text-navy">{t}</a>)}
          </nav>
          <div className="hidden items-center gap-4 md:flex">
            <Link href={entrar.href} className="text-sm font-semibold hover:text-primary">{entrar.txt}</Link>
            <a href={CONTATO} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-md shadow-brand/30 transition hover:-translate-y-0.5">Falar com a gente</a>
          </div>
          <div className="flex items-center gap-3 md:hidden">
            <Link href={entrar.href} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-md shadow-brand/30 active:scale-[.97]">{entrar.txt}</Link>
            <button onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button>
          </div>
        </div>
        {menu && (
          <div className="il-fade-up border-t border-border bg-white px-5 pb-5 md:hidden">
            {links.map(([t, h]) => <a key={h} href={h} onClick={() => setMenu(false)} className="block py-3 text-sm font-medium">{t}</a>)}
          </div>
        )}
      </header>

      {/* HERO */}
      <section id="topo" className="relative px-5 pb-16 pt-32 lg:pt-36">
        <div className="pointer-events-none absolute -right-40 top-10 h-[34rem] w-[34rem] rounded-full bg-brand/10 blur-3xl" />
        <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <span className="il-fade-up inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <span className="relative flex h-2 w-2"><span className="il-ring absolute inline-flex h-full w-full rounded-full bg-brand" /><span className="h-2 w-2 rounded-full bg-brand" /></span>
              Sistema de gestão para locadoras
            </span>
            <h1 className="il-fade-up mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl" style={{ animationDelay: "100ms" }}>
              Sua locadora inteira numa tela só, do contrato à <span className="text-brand">devolução.</span>
            </h1>
            <p className="il-fade-up mt-6 max-w-lg text-lg text-muted-foreground" style={{ animationDelay: "200ms" }}>
              Contratos, frota, cobrança, financeiro e manutenção num sistema feito para quem aluga: carros, máquinas, andaimes ou itens de festa.
            </p>
            <div className="il-fade-up mt-8 flex flex-wrap gap-3" style={{ animationDelay: "300ms" }}>
              <Botao href={CONTATO}>Agendar demonstração <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Botao>
              <Botao href="#funcionalidades" variante="claro">Ver como funciona</Botao>
            </div>
            <ul className="il-fade-up mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground" style={{ animationDelay: "400ms" }}>
              {["Roda no navegador e no celular", "Importação das suas planilhas", "Suporte pelo WhatsApp"].map((t) => (
                <li key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-600" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="il-fade-up" style={{ animationDelay: "250ms" }}><Mockup /></div>
        </div>
      </section>

      {/* SEGMENTOS */}
      <section className="border-y border-border bg-white py-5">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5">
          <p className="hidden shrink-0 text-xs font-medium text-muted-foreground sm:block">Feito para locadoras de</p>
          <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
            <div className="il-marquee flex w-max gap-3">
              {[...SEGMENTOS, ...SEGMENTOS].map((s, i) => <span key={i} className="whitespace-nowrap rounded-full bg-muted px-3.5 py-1.5 text-xs font-medium text-navy">{s}</span>)}
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEMA */}
      <section className="px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Titulo kicker="O problema" sub="Quando cada coisa fica num lugar, o controle escapa justamente onde dói mais.">Sua locadora cresceu e a planilha ficou para trás?</Titulo>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PROBLEMAS.map((p, i) => (
              <Reveal key={p.t} delay={i * 70}>
                <div className="group h-full rounded-2xl border border-border bg-white p-6 transition duration-300 hover:-translate-y-1.5 hover:border-brand/40 hover:shadow-xl hover:shadow-brand/10">
                  <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-primary transition group-hover:rotate-6 group-hover:scale-110"><p.icon className="h-5 w-5" /></span>
                  <h3 className="font-semibold">{p.t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
                </div>
              </Reveal>
            ))}
            <Reveal delay={350}>
              <div className="flex h-full flex-col justify-between rounded-2xl bg-brand-soft p-6">
                <div>
                  <h3 className="text-lg font-bold">O iloca junta tudo isso num lugar só.</h3>
                  <p className="mt-2 text-sm text-navy/70">Veja com os itens da sua locadora, numa conversa sem compromisso.</p>
                </div>
                <div className="mt-5"><Botao href={CONTATO}>Agendar demonstração</Botao></div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FUNCIONALIDADES */}
      <section id="funcionalidades" className="bg-muted/60 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Titulo kicker="Funcionalidades" sub="O contrato puxa o item, o item puxa a cobrança, a cobrança cai no financeiro. Sem redigitar nada.">Tudo o que a locadora precisa, conectado</Titulo>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FUNCOES.map((f, i) => (
              <Reveal key={f.t} delay={(i % 4) * 80}>
                <div className="group h-full rounded-2xl border border-border bg-white p-5 transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-navy/10">
                  <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-primary transition group-hover:bg-brand group-hover:text-white"><f.icon className="h-[18px] w-[18px]" /></span>
                  <h3 className="font-semibold">{f.t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* DIFERENCIAIS */}
      <section id="diferenciais" className="px-5 py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Diferenciais</p>
            <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Sistema genérico adapta a locadora. O iloca foi feito para ela.</h2>
            <p className="mt-4 text-muted-foreground">Locação tem regra própria: período, diária, medição, vistoria, item que sai e precisa voltar. O iloca nasceu desse fluxo, não de um ERP de varejo adaptado.</p>
            <div className="mt-7"><Botao href={CONTATO}>Quero conhecer o iloca</Botao></div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-2xl border border-border bg-white p-6">
                <p className="mb-4 text-sm font-semibold text-muted-foreground">Sem o iloca</p>
                <ul className="space-y-3.5">{SEM.map((s) => <li key={s} className="flex items-start gap-2.5 text-sm text-muted-foreground"><X className="mt-0.5 h-4 w-4 shrink-0 text-navy/30" />{s}</li>)}</ul>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-2xl bg-navy p-6 text-white shadow-2xl shadow-navy/30">
                <Logo className="mb-4 h-6" color="#fff" />
                <ul className="space-y-3.5">{COM.map((s) => <li key={s} className="flex items-start gap-2.5 text-sm"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />{s}</li>)}</ul>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ÁREAS */}
      <section id="areas" className="bg-muted/60 px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Titulo kicker="Para cada área">Cada pessoa da equipe vê o que precisa</Titulo>
          <Reveal>
            <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
              <div className="flex gap-1 overflow-x-auto border-b border-border p-2">
                {Object.keys(AREAS).map((k) => (
                  <button key={k} onClick={() => setArea(k)} className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition ${area === k ? "bg-brand-soft text-primary" : "text-muted-foreground hover:text-navy"}`}>{k}</button>
                ))}
              </div>
              <div key={area} className="il-fade-up grid gap-8 p-8 md:grid-cols-2 md:items-center md:p-12">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{a.kicker}</p>
                  <h3 className="mt-2 text-2xl font-bold">{a.titulo}</h3>
                  <p className="mt-3 text-muted-foreground">{a.texto}</p>
                </div>
                <ul className="space-y-2.5">
                  {a.pontos.map((p, i) => (
                    <li key={p} className="il-fade-up flex items-center gap-3 rounded-lg bg-muted px-4 py-3 text-sm font-medium" style={{ animationDelay: `${i * 80}ms` }}>
                      <Check className="h-4 w-4 shrink-0 text-emerald-600" />{p}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* PASSOS */}
      <section className="px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Titulo kicker="Como começar">Da planilha ao iloca em três passos</Titulo>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {PASSOS.map((p, i) => (
              <Reveal key={p.n} delay={i * 120}>
                <div className="h-full rounded-2xl border border-border bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
                  <span className="rounded-md border border-border px-2 py-0.5 font-mono text-xs text-primary">{p.n}</span>
                  <h3 className="mt-4 text-lg font-bold">{p.t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PLANOS E PREÇOS */}
      <section id="precos" className="px-5 py-24">
        <div className="mx-auto max-w-6xl">
          <Titulo kicker="Planos e preços" sub="Escolha o plano pelo número de usuários da sua operação.">
            Preço simples, do tamanho da sua locadora
          </Titulo>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PLANOS.map((plano, i) => (
              <Reveal key={plano.usuarios} delay={i * 90}>
                <div className="flex h-full flex-col rounded-2xl border border-border bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg">
                  <p className="text-sm font-semibold text-navy">{plano.usuarios}</p>
                  <p className="mt-4 text-4xl font-bold tracking-tight text-navy">{plano.preco}</p>
                  <p className="mt-1 text-sm text-muted-foreground">por mês</p>
                  <div className="mt-auto pt-8">
                    <Botao href={CONTATO} variante="claro">Contratar</Botao>
                  </div>
                </div>
              </Reveal>
            ))}
            <Reveal delay={PLANOS.length * 90}>
              <div className="flex h-full flex-col rounded-2xl bg-navy p-6 text-white shadow-lg">
                <p className="text-sm font-semibold text-white/80">Mais de 10 usuários</p>
                <p className="mt-4 text-2xl font-bold leading-tight">Orçamento personalizado</p>
                <p className="mt-3 text-sm text-white/70">Para operações maiores, montamos uma proposta sob medida para a sua locadora.</p>
                <div className="mt-auto pt-8">
                  <Botao href={CONTATO}>Entrar em contato <ArrowRight className="h-4 w-4" /></Botao>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="perguntas" className="bg-muted/60 px-5 py-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.4fr]">
          <Reveal>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Perguntas frequentes</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Ficou alguma dúvida?</h2>
            <p className="mt-4 text-muted-foreground">Se a sua não está aqui, mande uma mensagem. Quem responde é quem conhece o sistema.</p>
            <a href={CONTATO} className="mt-6 inline-flex items-center gap-2 rounded-lg border border-input bg-white px-4 py-2.5 text-sm font-semibold transition hover:border-navy"><MessageCircle className="h-4 w-4" />Conversar com a gente</a>
          </Reveal>
          <div className="space-y-3">
            {FAQ.map((f, i) => {
              const aberto = faq === i;
              return (
                <Reveal key={f.p} delay={i * 60}>
                  <div className="rounded-xl border border-border bg-white">
                    <button onClick={() => setFaq(aberto ? null : i)} className="flex w-full items-center justify-between gap-4 p-5 text-left text-sm font-semibold" aria-expanded={aberto}>
                      {f.p}
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition duration-300 ${aberto ? "rotate-45 bg-brand-soft text-primary" : "bg-muted"}`}><Plus className="h-3.5 w-3.5" /></span>
                    </button>
                    <div className={`grid transition-[grid-template-rows] duration-300 ${aberto ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <p className="overflow-hidden px-5 text-sm text-muted-foreground"><span className="block pb-5">{f.r}</span></p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="contato" className="px-5 py-24">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-navy px-8 py-16 text-white sm:px-14">
            <div className="pointer-events-none absolute -right-24 top-1/2 hidden h-[30rem] w-[30rem] -translate-y-1/2 md:block">
              {[100, 74, 48].map((p, i) => <span key={p} className={`absolute rounded-full border border-white/15 ${i % 2 ? "il-spin-rev" : "il-spin-slow"}`} style={{ inset: `${(100 - p) / 2}%` }} />)}
              <span className="il-ring absolute inset-[28%] rounded-full border border-brand/60" />
              <Dado className="il-wobble absolute inset-[30%] h-[40%] w-[40%]" />
            </div>
            <div className="relative max-w-lg">
              <h2 className="text-3xl font-bold leading-tight sm:text-4xl">Pronto para ver sua locadora numa tela só?</h2>
              <p className="mt-4 text-white/70">Mostramos o iloca funcionando com o tipo de item que você aluga. A conversa é rápida e sem compromisso.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Botao href={CONTATO}>Falar com a gente <ArrowRight className="h-4 w-4" /></Botao>
                <Botao href="/login" variante="escuro">Já sou cliente</Botao>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 md:flex-row">
          <div>
            <Logo className="h-6" color="var(--foreground)" />
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">Gestão inteligente para locadoras: contratos, frota, cobrança e financeiro num lugar só.</p>
          </div>
          <nav className="flex flex-wrap items-start gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {links.map(([t, h]) => <a key={h} href={h} className="hover:text-navy">{t}</a>)}
            <Link href="/login" className="hover:text-navy">Entrar</Link>
          </nav>
        </div>
        <div className="mx-auto mt-8 flex max-w-6xl items-center justify-between border-t border-border pt-5 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} iloca · R.L. Desenvolvimento de Software LTDA</span>
          <a href={CONTATO} className="font-semibold text-primary">Falar com a gente</a>
        </div>
      </footer>
    </div>
  );
}
