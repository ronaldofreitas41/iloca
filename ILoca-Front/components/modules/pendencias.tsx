"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarClock, Check, CircleAlert, Menu, Pencil, Plus, Trash2, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sidebar } from "@/components/layout/sidebar";
import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { Button } from "@/components/ui/button";
import {
  formatCurrency,
  formatDate,
  formatarDataHora,
  brParaIso,
  formatarData,
  chamarApi,
  mensagemErro,
  avisoAtencao,
  avisoErro,
} from "@/lib/utils";
import type { DadosPendencias, PendenciaManual, AjudaPendente } from "@/lib/types";
import type { ChangeEvent } from "react";
import { Image as ImageIcon } from "lucide-react";
import { BotaoCamera } from "@/components/ui/botao-camera";
import { BotaoDitado } from "@/components/ui/botao-ditado";
import { lerImagemComprimida } from "@/lib/utils";

const vazio: DadosPendencias = { manuais: [], medicoesAGerar: [], contratos: [], revisoes: [], ajudas: [], documentos: [], seguros: [], pneus: [], romaneios: [], os: [], acesso: {} };

function prazo(dias: number | null) {
  if (dias === null) return "";
  if (dias < 0) return `vencido há ${-dias} dia(s)`;
  if (dias === 0) return "vence hoje";
  return `vence em ${dias} dia(s)`;
}

/** Linha vencida: fundo preto com texto claro e faixa vermelha, para destacar a pendência. */
const FUNDO_VENCIDO =
  "border-l-4 border-red-600 bg-black text-white [&_.text-muted-foreground]:!text-gray-300 [&_.text-red-700]:!text-red-300 [&_a]:!text-white";
const vencido = (dias: number | null | undefined) => dias !== null && dias !== undefined && dias < 0;
const passou = (data?: string | null) => {
  if (!data) return false;
  const hoje = new Date();
  const iso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  return data.slice(0, 10) < iso;
};

/** Progresso do prazo: da abertura até o fim do dia do prazo. Verde até 50%, amarelo até 75%, depois vermelho. */
function BarraPrazo({ criadoEm, vencimento }: { criadoEm?: string | null; vencimento: string }) {
  const [a, m, d] = vencimento.slice(0, 10).split("-").map(Number);
  const fim = new Date(a, m - 1, d, 23, 59, 59).getTime();
  const inicio = criadoEm ? new Date(criadoEm).getTime() : NaN;
  if (!Number.isFinite(inicio) || fim <= inicio) return null;
  const pct = Math.min(100, Math.max(0, ((Date.now() - inicio) / (fim - inicio)) * 100));
  const cor = pct < 50 ? "bg-green-500" : pct < 75 ? "bg-yellow-400" : "bg-red-500";
  return (
    <span className="mt-1 flex items-center gap-2" title={`${Math.round(pct)}% do prazo consumido`}>
      <span className="h-2 w-40 max-w-full overflow-hidden rounded-full bg-muted">
        <span className={`block h-full rounded-full ${cor}`} style={{ width: `${pct}%` }} />
      </span>
      <span className="text-xs text-muted-foreground">{Math.round(pct)}%</span>
    </span>
  );
}

/** Fundo de cada prioridade: preto (alta), amarelo (média) e azul (baixa). */
const PRIORIDADES = {
  alta: { rotulo: "ALTA", fundo: "bg-black text-white [&_.text-muted-foreground]:text-neutral-300", selo: "bg-white text-black" },
  media: { rotulo: "MÉDIA", fundo: "bg-amber-200 text-black [&_.text-muted-foreground]:text-neutral-700", selo: "bg-amber-600 text-white" },
  baixa: { rotulo: "BAIXA", fundo: "bg-sky-100 text-black [&_.text-muted-foreground]:text-neutral-700", selo: "bg-sky-700 text-white" },
} as const;

/** Agrupa os alertas pela placa, na ordem em que a placa aparece primeiro. */
function porPlaca<T extends { placa?: string | null; equipamento?: string | null }>(lista: T[]): [string, T[]][] {
  const grupos = new Map<string, T[]>();
  for (const item of lista) {
    const chave = item.placa || item.equipamento || "Sem identificação";
    grupos.set(chave, [...(grupos.get(chave) ?? []), item]);
  }
  return [...grupos.entries()];
}

function Bloco({ titulo, descricao, quantidade, children, destaque = false }: { titulo: string; descricao: string; quantidade: number; children: ReactNode; destaque?: boolean }) {
  if (quantidade === 0) return null;
  return (
    <section className={destaque ? "overflow-hidden rounded-xl border-2 border-amber-400 bg-card shadow-md" : "overflow-hidden rounded-xl border border-border bg-card"}>
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className={destaque ? "text-lg font-bold" : "font-semibold"}>{titulo}</h2>
          <p className="text-xs text-muted-foreground">{descricao}</p>
        </div>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{quantidade}</span>
      </div>
      <ul className="divide-y divide-border">{children}</ul>
    </section>
  );
}

export function Pendencias() {
  const [dados, setDados] = useState<DadosPendencias>(vazio);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [novaAberta, setNovaAberta] = useState(false);
  const [nova, setNova] = useState({ titulo: "", descricao: "", vencimento: "", responsavel: "", prioridade: "media" });
  const [salvandoNova, setSalvandoNova] = useState(false);
  const [remarcando, setRemarcando] = useState<PendenciaManual | null>(null);
  const [novoPrazo, setNovoPrazo] = useState("");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  // foto: undefined = não mexer; "" = remover; texto = nova imagem
  const [foto, setFoto] = useState<string | undefined>(undefined);
  const [temFotoSalva, setTemFotoSalva] = useState(false);
  const [fotoAberta, setFotoAberta] = useState<string | null>(null);

  async function escolherFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    try {
      setFoto(await lerImagemComprimida(arquivo));
    } catch (e) {
      avisoErro(mensagemErro(e));
    }
  }

  async function verFoto(id: string) {
    try {
      const salva = await chamarApi<{ foto?: string }>(`/api/pendencias-manuais/${id}`, "GET", undefined, { semBarra: true });
      if (salva?.foto) setFotoAberta(salva.foto);
    } catch (e) {
      avisoErro(mensagemErro(e));
    }
  }

  function ditar(texto: string) {
    const frase = texto.charAt(0).toUpperCase() + texto.slice(1);
    setNova((atual) => ({
      ...atual,
      titulo: atual.titulo.trim() ? atual.titulo : frase.slice(0, 80),
      descricao: atual.descricao.trim() ? `${atual.descricao.trim()} ${frase}` : frase,
    }));
  }

  function abrirNova() {
    setEditandoId(null);
    setNova({ titulo: "", descricao: "", vencimento: "", responsavel: "", prioridade: "media" });
    setFoto(undefined);
    setTemFotoSalva(false);
    setNovaAberta(true);
  }

  function abrirEdicao(m: PendenciaManual) {
    setEditandoId(m.id);
    setFoto(undefined);
    setTemFotoSalva(Boolean(m.tem_foto));
    setNova({ titulo: m.titulo, descricao: m.descricao ?? "", vencimento: m.vencimento?.slice(0, 10) ?? "", responsavel: m.responsavel ?? "", prioridade: m.prioridade ?? "media" });
    setNovaAberta(true);
  }

  async function remarcarManual() {
    if (!remarcando) return;
    const iso = brParaIso(novoPrazo);
    if (!iso) return avisoAtencao("Informe o novo prazo no formato DD/MM/AAAA.");
    try {
      await chamarApi("/api/pendencias", "POST", { acao: "remarcar_manual", id: remarcando.id, vencimento: iso }, { semBarra: true });
      setRemarcando(null);
      setNovoPrazo("");
      await carregar(true);
    } catch (e) {
      avisoErro(mensagemErro(e));
    }
  }

  async function recusarAjuda(ajuda: AjudaPendente) {
    if (!confirm(`Recusar a ajuda de ${ajuda.motorista ?? "motorista"} de ${ajuda.mes}? Nenhuma conta a pagar será gerada.`)) return;
    const chave = `${ajuda.ajudaId}-${ajuda.mes}`;
    setConfirmando(chave);
    try {
      await chamarApi("/api/pendencias", "POST", { acao: "recusar_ajuda", ajudaId: ajuda.ajudaId, mes: ajuda.mes }, { semBarra: true });
      await carregar(true);
    } catch (e) {
      avisoErro(mensagemErro(e));
    } finally {
      setConfirmando(null);
    }
  }

  async function criarManual() {
    if (!nova.titulo.trim()) return avisoAtencao("Informe o título da pendência.");
    setSalvandoNova(true);
    try {
      await chamarApi("/api/pendencias", "POST", editandoId ? { acao: "editar_manual", id: editandoId, ...nova, foto } : { acao: "criar_manual", ...nova, foto }, { semBarra: true });
      setNovaAberta(false);
      setEditandoId(null);
      setNova({ titulo: "", descricao: "", vencimento: "", responsavel: "", prioridade: "media" });
      await carregar(true);
    } catch (e) {
      avisoErro(mensagemErro(e));
    } finally {
      setSalvandoNova(false);
    }
  }

  async function acaoManual(acao: "concluir_manual" | "excluir_manual", m: PendenciaManual) {
    if (acao === "excluir_manual" && !confirm(`Excluir a pendência "${m.titulo}"?`)) return;
    try {
      await chamarApi("/api/pendencias", "POST", { acao, id: m.id }, { semBarra: true });
      await carregar(true);
    } catch (e) {
      avisoErro(mensagemErro(e));
    }
  }

  /** `emSegundoPlano`: atualização depois de uma ação, sem barra de progresso nem recarregar a tela. */
  async function carregar(emSegundoPlano = false) {
    if (!emSegundoPlano) setCarregando(true);
    setErro("");
    try {
      const response = await fetch("/api/pendencias", { credentials: "include", semBarra: emSegundoPlano });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setDados({ ...vazio, ...payload });
    } catch (e) {
      setErro(mensagemErro(e, "Não foi possível carregar as pendências."));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  /** Item do plano vencido: o aviso pode ser adiado daqui mesmo. */
  async function adiarItemPlano(id: string, nome: string) {
    const resposta = window.prompt(`Adiar o aviso de "${nome}" por quantos dias? (1 a 30)`, "30");
    if (resposta === null) return;
    const dias = Number(resposta);
    if (!Number.isInteger(dias) || dias < 1 || dias > 30) return avisoAtencao("Informe de 1 a 30 dias.");
    try {
      await chamarApi(`/api/plano-manutencao/${id.replace("plano-", "")}/adiar`, "POST", { dias });
      await carregar(true);
    } catch (e) {
      avisoErro(mensagemErro(e, "Não foi possível adiar o aviso."));
    }
  }

  async function confirmarAjuda(ajuda: AjudaPendente) {
    const chave = `${ajuda.ajudaId}-${ajuda.mes}`;
    setConfirmando(chave);
    try {
      await chamarApi("/api/pendencias", "POST", { acao: "confirmar_ajuda", ajudaId: ajuda.ajudaId, mes: ajuda.mes }, { semBarra: true });
      await carregar(true);
    } catch (e) {
      avisoErro(mensagemErro(e));
    } finally {
      setConfirmando(null);
    }
  }

  const [podeAdiar, setPodeAdiar] = useState(false);
  useEffect(() => setPodeAdiar(usuarioPode(usuarioLogado(), "manutencao:adiar_plano")), []);

  const total =
    dados.ajudas.length + dados.documentos.length + dados.seguros.length + dados.pneus.length + dados.romaneios.length + dados.revisoes.length + dados.manuais.length + dados.contratos.length + dados.medicoesAGerar.length + (dados.os?.length ?? 0);

  return (
    <div className="min-h-screen bg-gray-200 text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        <Sidebar collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} />
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Fechar menu"
              className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2 text-foreground shadow-sm"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center gap-3 border-b border-border bg-gray-200/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold tracking-tight sm:text-2xl">Gestão à vista</h1>
            <p className="text-sm text-muted-foreground">Você vê apenas os alertas das áreas liberadas para o seu usuário</p>
          </div>
          <Button className={dados.acesso.manuais === false ? "hidden" : ""} onClick={() => abrirNova()}>
            <Plus className="mr-1 h-4 w-4" /> Nova pendência
          </Button>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          {erro && (
            <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              <CircleAlert className="h-5 w-5 shrink-0" /> {erro}
            </div>
          )}
          {carregando && <p className="py-10 text-center text-muted-foreground">Carregando pendências...</p>}
          {!carregando && !erro && total === 0 && (
            <p className="py-10 text-center text-muted-foreground">Nenhuma pendência no momento.</p>
          )}

          <Bloco destaque titulo="Pendências cadastradas" descricao="Criadas por usuários. Ao concluir, saem da lista; as vencidas de meses anteriores são removidas na virada do mês." quantidade={dados.manuais.length}>
            {dados.manuais.map((m) => (
              <li key={m.id} className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-base ${PRIORIDADES[m.prioridade ?? "media"].fundo} ${vencido(m.diasParaVencer) ? "border-l-8 border-red-600" : ""}`}>
                <span className="min-w-0">
                  <span className={`mr-2 rounded px-2 py-0.5 text-xs font-bold ${PRIORIDADES[m.prioridade ?? "media"].selo}`}>{PRIORIDADES[m.prioridade ?? "media"].rotulo}</span>
                  <strong className="text-lg">{m.titulo}</strong>
                  {vencido(m.diasParaVencer) && <span className="ml-2 rounded bg-red-600 px-2 py-0.5 text-xs font-bold text-white">VENCIDA</span>}
                  {(m.remarcacoes ?? 0) > 0 && (
                    <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800">
                      remarcada {m.remarcacoes}x
                    </span>
                  )}
                  {m.descricao && <span className="block whitespace-pre-wrap text-xs text-muted-foreground">{m.descricao}</span>}
                  <span className="block text-xs text-muted-foreground">
                    {[
                      m.vencimento ? `prazo ${formatDate(m.vencimento)} (${prazo(m.diasParaVencer)})` : "sem prazo",
                      m.responsavel ? `responsável: ${m.responsavel}` : "",
                      m.criado_por ? `criada por ${m.criado_por}` : "criada por usuário não identificado",
                      m.criado_em ? `aberta em ${formatarDataHora(m.criado_em, "", { dateStyle: "short", timeStyle: "short" })}` : "",
                    ].filter(Boolean).join(" — ")}
                  </span>
                  {m.vencimento && <BarraPrazo criadoEm={m.remarcada_em ?? m.criado_em} vencimento={m.vencimento} />}
                </span>
                <span className="flex flex-wrap gap-2 text-foreground">
                  {m.tem_foto && (
                    <Button size="sm" variant="outline" onClick={() => verFoto(m.id)}>
                      <ImageIcon className="mr-1 h-4 w-4" /> Foto
                    </Button>
                  )}
                  <Button size="sm" variant="outline" aria-label="Editar pendência" onClick={() => abrirEdicao(m)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setRemarcando(m); setNovoPrazo(""); }}>
                    <CalendarClock className="mr-1 h-4 w-4" /> Remarcar
                  </Button>
                  <Button size="sm" onClick={() => acaoManual("concluir_manual", m)}>
                    <Check className="mr-1 h-4 w-4" /> Concluir
                  </Button>
                  {m.podeExcluir && (
                    <Button size="sm" variant="outline" aria-label="Excluir pendência" onClick={() => acaoManual("excluir_manual", m)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </Bloco>

          <Bloco titulo="Contratos próximos do vencimento" descricao="Faltam 15 dias ou menos para o fim do período. Combine um novo contrato com o cliente. O alerta para quando o prazo termina ou o contrato é finalizado." quantidade={dados.contratos.length}>
            {dados.contratos.map((c) => (
              <li key={c.id} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm ${vencido(c.diasParaVencer) ? FUNDO_VENCIDO : ""}`}>
                <span>
                  <strong>{c.numero}</strong> — {c.contratante || "Sem contratante"}{c.obra ? ` · ${c.obra}` : ""}
                  <span className={`block text-xs ${c.diasParaVencer !== null && c.diasParaVencer < 0 ? "text-red-700" : "text-muted-foreground"}`}>
                    fim do período {formatDate(c.data_fim)} ({prazo(c.diasParaVencer)})
                  </span>
                </span>
                {dados.acesso.contratos && <Link className="text-xs text-primary underline" href="/contratos">Abrir contratos</Link>}
              </li>
            ))}
          </Bloco>

          <Bloco titulo="Medições a gerar" descricao="Contratos aprovados cujo ciclo de medição fecha hoje (ou já fechou) e ainda não têm a medição lançada." quantidade={dados.medicoesAGerar.length}>
            {dados.medicoesAGerar.map((m) => (
              <li key={m.id} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm ${m.diasAtraso > 0 ? FUNDO_VENCIDO : ""}`}>
                <span>
                  <strong>Gerar a medição do contrato {m.numero}</strong>{m.contratante ? ` — ${m.contratante}` : ""}{m.obra ? ` · ${m.obra}` : ""}
                  <span className="block text-xs text-muted-foreground">
                    Ciclo {m.ciclo}: {formatDate(m.cicloInicio)} a {formatDate(m.cicloFim)} — {m.diasAtraso === 0 ? "a medição deve ser gerada hoje" : `atrasada há ${m.diasAtraso} dia(s)`}
                  </span>
                </span>
                {dados.acesso.medicoes && <Link className="text-xs text-primary underline" href="/medicoes">Gerar medição</Link>}
              </li>
            ))}
          </Bloco>

          <Bloco titulo="Motorista/Corretores a confirmar" descricao="Recorrentes: aparecem 7 dias antes do vencimento. Confirmar gera a conta a pagar; recusar tira da lista sem gerar conta." quantidade={dados.ajudas.length}>
            {dados.ajudas.map((a) => {
              const chave = `${a.ajudaId}-${a.mes}`;
              return (
                <li key={chave} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm ${vencido(a.diasParaVencer) ? FUNDO_VENCIDO : ""}`}>
                  <span>
                    <strong>{a.motorista}</strong> {a.tipo === "corretor" ? "(corretor) " : ""}{a.empresa ? `· ${a.empresa}` : ""} {a.placa ? `· ${a.placa}` : ""}
                    <span className="block text-xs text-muted-foreground">
                      {a.valor == null ? "valor oculto" : formatCurrency(a.valor)} — vencimento {formatDate(a.vencimento)} ({prazo(a.diasParaVencer)})
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={confirmando === chave} onClick={() => recusarAjuda(a)}>
                      <X className="mr-1 h-4 w-4" /> Recusar
                    </Button>
                    <Button size="sm" disabled={confirmando === chave} onClick={() => confirmarAjuda(a)}>
                      <Check className="mr-1 h-4 w-4" /> {confirmando === chave ? "Confirmando..." : "Confirmar"}
                    </Button>
                  </span>
                </li>
              );
            })}
          </Bloco>

          <Bloco titulo="Vencimentos de documentos da frota" descricao="Cronotacógrafo, Inmetro, ANTT e outros — alerta 10 dias antes." quantidade={dados.documentos.length}>
            {dados.documentos.map((d) => (
              <li key={`${d.equipamentoId}-${d.documento}`} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm ${vencido(d.diasParaVencer) ? FUNDO_VENCIDO : ""}`}>
                <span>
                  <strong>{d.placa}</strong> — {d.documento}
                  <span className="block text-xs text-muted-foreground">{formatDate(d.vencimento)} ({prazo(d.diasParaVencer)})</span>
                </span>
                {dados.acesso.frota && <Link className="text-xs text-primary underline" href="/frota">Abrir frota</Link>}
              </li>
            ))}
          </Bloco>

          <Bloco titulo="Revisões vencidas" descricao="Por placa: itens do plano de manutenção e revisões que alcançaram o km ou horímetro. Saem daqui quando a OS de Plano de Manutenção for lançada ou a revisão for atualizada." quantidade={dados.revisoes.length}>
            {porPlaca(dados.revisoes).map(([placa, alertas]) => (
              <li key={placa} className={`px-4 py-3 text-sm ${FUNDO_VENCIDO}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-base">{placa}</strong>
                  <span className="flex items-center gap-3">
                    <span className="text-xs">{alertas.length} {alertas.length === 1 ? "alerta" : "alertas"}</span>
                    {dados.acesso.acomp_revisao && <Link className="text-xs text-primary underline" href="/acomp-revisao">Abrir revisões</Link>}
                  </span>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {alertas.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-red-300 pl-3">
                      <span>
                        {String(r.id).startsWith("plano-") ? `Plano: ${r.tipo}` : r.tipo || "Revisão"}
                        <span className="block text-xs text-red-700">
                          {r.faltaKm !== null && `Km: ${r.faltaKm <= 0 ? `passou ${Math.abs(r.faltaKm).toLocaleString("pt-BR")} km` : "no limite"}`}
                          {r.faltaKm !== null && r.faltaHr !== null && " · "}
                          {r.faltaHr !== null && `Horímetro: ${r.faltaHr <= 0 ? `passou ${Math.abs(r.faltaHr).toLocaleString("pt-BR")} h` : "no limite"}`}
                          {r.faltaKm === null && r.faltaHr === null && "Marcada como vencida"}
                        </span>
                      </span>
                      {String(r.id).startsWith("plano-") && podeAdiar && (
                        <Button size="sm" variant="outline" className="text-foreground" onClick={() => adiarItemPlano(String(r.id), r.tipo || "item")}>Adiar aviso</Button>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </Bloco>

          <Bloco titulo="OS em aberto" descricao="Ordens de serviço com entrada há 3 dias ou mais e ainda não finalizadas." quantidade={dados.os?.length ?? 0}>
            {(dados.os ?? []).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>
                  <strong>{o.os_num || "OS"}</strong> — {o.placa || "sem placa"}
                  <span className="block text-xs text-red-700">Entrada em {formatDate(o.entrada)} · aberta há {o.diasAberta} dia(s)</span>
                </span>
                {dados.acesso.manutencao && <Link className="text-xs text-primary underline" href="/manutencao">Abrir manutenção</Link>}
              </li>
            ))}
          </Bloco>

          <Bloco titulo="Seguros a vencer" descricao="Apólices que vencem em até 15 dias." quantidade={dados.seguros.length}>
            {dados.seguros.map((s) => (
              <li key={s.id} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm ${vencido(s.diasParaVencer) ? FUNDO_VENCIDO : ""}`}>
                <span>
                  <strong>{s.seguradora}</strong> — apólice {s.numero_apolice}
                  <span className="block text-xs text-muted-foreground">
                    {formatDate(s.data_fim)} ({prazo(s.diasParaVencer)}) · {(s.placas ?? []).join(", ")}
                  </span>
                </span>
                {dados.acesso.seguro && <Link className="text-xs text-primary underline" href="/seguro">Abrir seguros</Link>}
              </li>
            ))}
          </Bloco>

          <Bloco titulo="Entradas de pneus pendentes" descricao="Pneus retirados do estoque em OS de troca: cadastre a carcaça que entrou." quantidade={dados.pneus.length}>
            {dados.pneus.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span><strong>{p.os_num}</strong> — placa {p.placa}</span>
                {dados.acesso.pneus && <Link className="text-xs text-primary underline" href={`/pneus?entrada=${p.id}`}>Lançar entrada</Link>}
              </li>
            ))}
          </Bloco>

          <Bloco titulo="Romaneios de reforma aguardando retorno" descricao="Pneus enviados à reformadora que ainda não voltaram." quantidade={dados.romaneios.length}>
            {dados.romaneios.map((r) => (
              <li key={r.id} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm ${passou(r.previsao_retorno) ? FUNDO_VENCIDO : ""}`}>
                <span>
                  <strong>{r.numero}</strong> — {r.reformadora}
                  <span className="block text-xs text-muted-foreground">Previsão de retorno: {formatDate(r.previsao_retorno)}</span>
                </span>
                {dados.acesso.pneus && <Link className="text-xs text-primary underline" href={`/pneus?retorno=${r.id}`}>Lançar retorno</Link>}
              </li>
            ))}
          </Bloco>

        </main>
      </div>

      <Dialog open={!!remarcando} onOpenChange={(aberto) => !aberto && setRemarcando(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Remarcar pendência</DialogTitle>
            <DialogDescription>{remarcando?.titulo}{(remarcando?.remarcacoes ?? 0) > 0 ? ` — já remarcada ${remarcando?.remarcacoes}x` : ""}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Novo prazo de solução</Label>
            <Input inputMode="numeric" dataBr placeholder="DD/MM/AAAA" maxLength={10} value={novoPrazo} onChange={(e) => setNovoPrazo(formatarData(e.target.value))} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemarcando(null)}>Cancelar</Button>
            <Button onClick={remarcarManual}>Remarcar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(fotoAberta)} onOpenChange={(aberta) => !aberta && setFotoAberta(null)}>
        <DialogContent className="bg-card sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Foto da pendência</DialogTitle>
          </DialogHeader>
          {fotoAberta && <img src={fotoAberta} alt="Foto da pendência" className="max-h-[75vh] w-full object-contain" />}
        </DialogContent>
      </Dialog>

      <Dialog open={novaAberta} onOpenChange={setNovaAberta}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editandoId ? "Editar pendência" : "Nova pendência"}</DialogTitle>
            <DialogDescription>{editandoId ? "Altere os dados da pendência." : "Fica visível para quem acessa Gestão à vista até ser concluída."}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <BotaoDitado onTexto={ditar} />
            <div className="space-y-2">
              <Label>Título *</Label>
              <Input value={nova.titulo} maxLength={200} onChange={(e) => setNova({ ...nova, titulo: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Descrição</Label>
              <textarea
                className="min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={nova.descricao}
                onChange={(e) => setNova({ ...nova, descricao: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Prioridade</Label>
              <div className="flex gap-2">
                {(["alta", "media", "baixa"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={nova.prioridade === p}
                    onClick={() => setNova({ ...nova, prioridade: p })}
                    className={`flex-1 rounded-md border px-3 py-2 text-sm font-bold ${nova.prioridade === p ? `${PRIORIDADES[p].fundo} ring-2 ring-primary` : "border-input bg-background"}`}
                  >
                    {PRIORIDADES[p].rotulo}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Prazo de solução</Label>
                <Input type="date" value={nova.vencimento} onChange={(e) => setNova({ ...nova, vencimento: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Responsável</Label>
                <Input value={nova.responsavel} maxLength={150} onChange={(e) => setNova({ ...nova, responsavel: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pendencia-foto">Foto</Label>
              <Input id="pendencia-foto" type="file" accept="image/*" onChange={escolherFoto} />
              <BotaoCamera onChange={escolherFoto} />
              {foto ? (
                <img src={foto} alt="Foto da pendência" className="max-h-48 rounded-md border" />
              ) : temFotoSalva && foto === undefined ? (
                <p className="text-xs text-muted-foreground">Já existe uma foto salva. Escolha outra para trocar.</p>
              ) : null}
              {(foto || (temFotoSalva && foto === undefined)) && (
                <Button type="button" size="sm" variant="ghost" onClick={() => setFoto("")}>
                  <Trash2 className="mr-1 h-4 w-4" /> Remover foto
                </Button>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setNovaAberta(false)}>Cancelar</Button>
              <Button onClick={criarManual} disabled={salvandoNova}>{salvandoNova ? "Salvando..." : editandoId ? "Salvar alterações" : "Criar pendência"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
