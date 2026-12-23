"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { semPermissaoDeLeitura } from "@/lib/utils";
import { recusadoPeloPlano } from "@/lib/planos";

/** Nome amigável do que está sendo carregado, a partir do endereço da API. */
const NOMES: Record<string, string> = {
  estoque: "o estoque",
  manutencoes: "as manutenções",
  medicoes: "as medições",
  despesas: "as contas a pagar",
  "contas-receber": "as contas a receber",
  "contas-bancarias": "as contas bancárias",
  fluxo: "o fluxo de caixa",
  prejuizos: "os prejuízos",
  pendencias: "a gestão à vista",
  relatorios: "o relatório",
  propostas: "as propostas",
  clientes: "os clientes",
  parceiros: "os parceiros",
  equipamentos: "a frota",
  implementos: "os implementos",
  pneus: "os pneus",
  mobilizacoes: "as mobilizações",
  vendas: "as vendas",
  funcionarios: "os funcionários",
  usuarios: "os usuários",
  empresas: "as empresas",
  seguros: "os seguros",
  revisoes: "as revisões",
  checklists: "os checklists",
  "checklist-itens": "os itens do checklist",
  "ajudas-motorista": "os registros de motorista/corretores",
  romaneios: "os romaneios de reforma",
  "pneu-pendencias": "as pendências de pneus",
  "pneus-historico": "o histórico dos pneus",
  "contas-vencidas": "as contas vencidas",
  auditoria: "a auditoria",
  tratativas: "as tratativas",
  contratos: "os contratos",
  investimentos: "os investimentos",
  nfs: "as notas fiscais",
  "nf-itens": "os itens das notas fiscais",
  "venda-itens": "os itens de venda",
  "tabelas-precos": "as tabelas de preços",
  prazos: "os prazos",
  configuracoes: "as configurações",
  "saidas-material": "as saídas de material",
};

/** Casos em que o segundo trecho do endereço muda o que está sendo carregado. */
const NOMES_COMPOSTOS: Record<string, string> = {
  "estoque/movimentacoes": "o histórico de movimentações do estoque",
  "pneus/historico": "o histórico dos pneus",
};

function descreverCarga(caminho: string) {
  const partes = caminho.replace(/^\/api\//, "").split("/");
  return NOMES_COMPOSTOS[`${partes[0]}/${partes[1]}`] ?? NOMES[partes[0]] ?? `os dados (${partes[0]})`;
}

/** Tempo que a barra leva para chegar a 100% e sair; a resposta só é entregue à tela depois disso. */
const ATRASO_ENTREGA_MS = 220;

/** O aviso de falha ao carregar some sozinho depois de 3 segundos. */
const DURACAO_AVISO_MS = 3_000;

async function extrairCausa(resposta: Response) {
  try {
    const dados = await resposta.clone().json();
    const texto = [dados?.error, dados?.detail].filter((t) => typeof t === "string" && t).join(" — ");
    if (texto) return texto;
  } catch {
    /* corpo sem JSON */
  }
  return resposta.statusText || `Erro ${resposta.status}`;
}

// A interceptação é instalada assim que este módulo carrega (antes dos efeitos das telas), para que
// a primeira busca de dados de cada tela já seja acompanhada pela barra e pelos avisos de erro.
let pendentesGlobais = 0;
const ouvintes = new Set<(n: number) => void>();
const notificar = () => ouvintes.forEach((fn) => fn(pendentesGlobais));

function instalarInterceptador() {
  if (typeof window === "undefined") return;
  const marcada = window as unknown as { __mh3FetchInstalado?: boolean };
  if (marcada.__mh3FetchInstalado) return;
  marcada.__mh3FetchInstalado = true;
  const original = window.fetch.bind(window);
  window.fetch = async (entrada: RequestInfo | URL, opcoes?: RequestInit) => {
    let url: URL | null = null;
    try {
      const texto = typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
      url = new URL(texto, window.location.origin);
    } catch {
      url = null;
    }
    const ehApi = !!url && url.origin === window.location.origin && url.pathname.startsWith("/api/");
    if (!ehApi || !url) return original(entrada, opcoes);

    const metodo = String(opcoes?.method ?? (typeof entrada === "object" && "method" in entrada ? entrada.method : "GET")).toUpperCase();
    const ehCarga = metodo === "GET" && !url.pathname.startsWith("/api/auth/");
    const comBarra = !opcoes?.semBarra;
    if (comBarra) {
      pendentesGlobais += 1;
      notificar();
    }
    try {
      const resposta = await original(entrada, opcoes);
      // Algo foi gravado: os contadores de alerta do menu precisam ser lidos de novo.
      if (metodo !== "GET" && resposta.ok && !url.pathname.startsWith("/api/auth/")) {
        window.dispatchEvent(new Event("mh3:dados-alterados"));
      }
      if (ehCarga && !resposta.ok && resposta.status !== 404) {
        const causa = await extrairCausa(resposta);
        const mensagem = `Não foi possível carregar ${descreverCarga(url.pathname)}: ${causa}`;
        if (!semPermissaoDeLeitura(causa) && !recusadoPeloPlano(causa)) toast.error(mensagem, { id: mensagem, duration: DURACAO_AVISO_MS });
      }
      return resposta;
    } catch (erro) {
      if (ehCarga && !(erro instanceof DOMException && erro.name === "AbortError")) {
        const mensagem = `Não foi possível carregar ${descreverCarga(url.pathname)}: sem conexão com o servidor. Verifique sua internet e tente novamente.`;
        toast.error(mensagem, { id: mensagem, duration: DURACAO_AVISO_MS });
      }
      throw erro;
    } finally {
      if (comBarra) {
        pendentesGlobais = Math.max(0, pendentesGlobais - 1);
        notificar();
      }
      // Última carga da tela: segura a entrega da resposta até a barra terminar de fechar,
      // para que a lista só atualize depois que a barra sumir.
      if (comBarra && ehCarga && pendentesGlobais === 0) await new Promise((r) => setTimeout(r, ATRASO_ENTREGA_MS));
    }
  };
}
instalarInterceptador();

/**
 * Barra de progresso exibida no começo da área onde os dados são listados (o <main> da tela) enquanto
 * houver dados sendo buscados na API. Quando termina, ela sai e os dados ocupam o espaço.
 * Também mostra aviso (toast) com a causa quando algum carregamento falha.
 */
export function CarregamentoProvider() {
  const caminho = usePathname();
  const [pendentes, setPendentes] = useState(pendentesGlobais);
  const [visivel, setVisivel] = useState(false);
  const [progresso, setProgresso] = useState(8);
  const [alvo, setAlvo] = useState<HTMLElement | null>(null);

  useEffect(() => {
    ouvintes.add(setPendentes);
    setPendentes(pendentesGlobais);
    return () => {
      ouvintes.delete(setPendentes);
    };
  }, []);

  // A barra acompanha exatamente as requisições: aparece quando a primeira começa e fecha assim que a última responde.
  const ativo = pendentes > 0;

  useEffect(() => {
    if (ativo) {
      setProgresso(8);
      setVisivel(true);
      return;
    }
    setProgresso(100);
    const t = setTimeout(() => setVisivel(false), 120);
    return () => clearTimeout(t);
  }, [ativo]);

  // Enquanto a requisição roda, a barra avança e para em no máximo 90% se demorar: só chega a 100% quando a resposta chega.
  useEffect(() => {
    if (!visivel || !ativo) return;
    const i = setInterval(() => setProgresso((p) => Math.min(90, p + Math.max(0.5, (90 - p) * 0.08))), 150);
    return () => clearInterval(i);
  }, [visivel, ativo]);

  // Ponto de encaixe: um bloco no início do <main> da tela atual (onde os dados são listados).
  useEffect(() => {
    if (!visivel) return;
    const main = document.querySelector("main");
    if (!main) {
      setAlvo(null);
      return;
    }
    const container = document.createElement("div");
    container.setAttribute("data-carregamento", "");
    main.prepend(container);
    setAlvo(container);
    return () => {
      container.remove();
      setAlvo(null);
    };
  }, [visivel, caminho]);

  // Na tela de login não mostra a barra de carregamento.
  if (!visivel || caminho?.startsWith("/login")) return null;

  const barra = (
    <div
      role="progressbar"
      aria-label="Carregando dados"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progresso)}
      className="rounded-xl border border-primary/30 bg-card p-5 shadow-sm"
    >
      <div className="mb-2 flex items-center justify-between text-sm font-medium text-foreground">
        <span>Carregando dados...</span>
        <span className="tabular-nums text-muted-foreground">{Math.round(progresso)}%</span>
      </div>
      <div className="h-3.5 w-full overflow-hidden rounded-full bg-primary/15">
        <div
          className="barra-progresso h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
          style={{ width: `${progresso}%` }}
        />
      </div>
    </div>
  );

  // Telas sem <main> (ex.: login): mantém uma barra fixa no topo.
  if (!alvo) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[9999] h-2 overflow-hidden bg-primary/15">
        <div className="barra-progresso h-full bg-primary transition-[width] duration-200" style={{ width: `${progresso}%` }} />
      </div>
    );
  }
  return createPortal(barra, alvo);
}
