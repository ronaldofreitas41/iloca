"use client";

import { NomeCadastroInput, useNomesCadastro, nomeNoCadastro } from "@/components/ui/nome-cadastro-input";
import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, FilePlus2, FileText, Menu, Plus, RotateCcw, Search, Trash2, Undo2, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  deleteRegistro,
  formatCurrency,
  formatDate,
  chamarApi,
  mensagemErro,
  avisoAtencao,
  avisoErro,
} from "@/lib/utils";
import type {
  LinhaProposta,
  PropostaCobranca,
  EquipamentoContrato,
  Contrato,
  FrotaContrato,
  ContratoForm,
} from "@/lib/types";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";

const num = (v: unknown) => Number(v) || 0;
const valorLinha = (l: LinhaProposta) => num(l.vm) || num(l.vh) * num(l.gar);
const linhasComValor = (p?: PropostaCobranca) => (p?.linhas || []).filter((l) => num(l.vh) > 0 || num(l.vm) > 0);

/** Valor e horas de cada equipamento, já calculados conforme o tipo de cobrança da proposta. */
function cobrancaDaProposta(p: PropostaCobranca | undefined, turno: number) {
  if (!p) return null;
  if (p.cobrancaModo === "hora") {
    const linhas = linhasComValor(p);
    const l = linhas.find((x) => x.turno === turno) || linhas[0];
    if (!l) return null;
    return { modo: "hora" as const, turno: l.turno, valor: valorLinha(l), horas: num(l.gar), valorHora: num(l.vh) };
  }
  return { modo: "fechado" as const, turno: p.turnoFechado || 1, valor: num(p.valorFechado), horas: 0, valorHora: 0 };
}

/** "R$ 200,00/h · 1 turno · 180 h" para cada combinação cobrada por hora no contrato. */
const resumoHora = (equips: EquipamentoContrato[]) => [
  ...new Set(
    equips
      .filter((e) => num(e.valor_hora) > 0)
      .map((e) => [`${formatCurrency(num(e.valor_hora))}/h`, e.turno ? `${e.turno} turno${e.turno > 1 ? "s" : ""}` : "", num(e.horas) ? `${num(e.horas)} h` : ""].filter(Boolean).join(" · ")),
  ),
];

const somaEquips = (equips: EquipamentoContrato[]) => equips.reduce((t, e) => t + num(e.valor), 0);
const textoModo = (p?: PropostaCobranca) => (!p ? "" : p.cobrancaModo === "hora" ? "Por hora trabalhada" : "Mensal fechado");

const CICLOS = ["01 a 30/31", "21 a 20", "Conforme calendário do contratante"];

function situacao(c: Contrato) {
  if (c.status === "finalizado") return { texto: "Finalizado", cor: "bg-slate-200 text-slate-800" };
  if (c.vencido) return { texto: "Vencido", cor: "bg-red-100 text-red-800" };
  if (c.status === "aprovado") return { texto: "Aprovado", cor: "bg-emerald-100 text-emerald-800" };
  if (c.status === "completo") return { texto: "Completo — aguardando aprovação", cor: "bg-blue-100 text-blue-800" };
  return { texto: "Dados incompletos", cor: "bg-amber-100 text-amber-800" };
}

const dia = (valor?: string | null) => (valor ? String(valor).slice(0, 10) : "");

export function Contratos() {
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const nomesClientes = useNomesCadastro(["clientes"]);
  const { autoria } = useAutoria("contratos", contratos);
  const [frota, setFrota] = useState<FrotaContrato[]>([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [editando, setEditando] = useState<Contrato | null>(null);
  const [form, setForm] = useState<ContratoForm | null>(null);
  const [frotaEscolhida, setFrotaEscolhida] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [propostas, setPropostas] = useState<Record<string, PropostaCobranca>>({});
  const [turnoSel, setTurnoSel] = useState(1);

  async function carregar() {
    try {
      const resposta = await fetch("/api/contratos", { credentials: "include" });
      const payload = await resposta.json();
      if (!resposta.ok) throw new Error(payload.error);
      setContratos(payload.data || []);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível carregar os contratos."));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    fetch("/api/equipamentos", { credentials: "include" })
      .then((r) => r.json())
      .then((p) => setFrota((p.data || []).filter((e: FrotaContrato) => e.placa)))
      .catch(() => undefined);
    fetch("/api/propostas", { credentials: "include" })
      .then((r) => r.json())
      .then((p) => {
        const lista: PropostaCobranca[] = Array.isArray(p) ? p : Array.isArray(p?.data) ? p.data : [];
        setPropostas(Object.fromEntries(lista.filter((x) => x.numero).map((x) => [String(x.numero), x])));
      })
      .catch(() => undefined);
  }, []);

  const propostaDe = (c?: Contrato | null) => (c?.proposta_numero ? propostas[c.proposta_numero] : undefined);

  const filtrados = useMemo(() => {
    const termo = busca.toLowerCase();
    return contratos.filter((c) =>
      [c.numero, c.contratante, c.obra, c.proposta_numero, ...c.equipamentos.map((e) => e.placa)].some((v) => String(v || "").toLowerCase().includes(termo)),
    );
  }, [contratos, busca]);
  const selecao = useSelecaoLote(filtrados.map((x) => x.id));

  /** Preenche valor e horas dos equipamentos (e o total do contrato) a partir da proposta. */
  function aplicarProposta(base: ContratoForm, p: PropostaCobranca | undefined, turno: number, sobrescrever: boolean): ContratoForm {
    const cob = cobrancaDaProposta(p, turno);
    if (!cob) return base;
    const equipamentos = base.equipamentos.map((e) => ({
      ...e,
      valor: sobrescrever || !num(e.valor) ? String(cob.valor) : e.valor,
      horas: cob.modo === "hora" && (sobrescrever || !num(e.horas)) ? String(cob.horas) : e.horas,
      cobranca: sobrescrever || !e.cobranca ? cob.modo : e.cobranca,
      turno: sobrescrever || !e.turno ? cob.turno : e.turno,
      valor_hora: sobrescrever || !num(e.valor_hora) ? cob.valorHora : e.valor_hora,
    }));
    const total = somaEquips(equipamentos);
    return { ...base, equipamentos, valor: sobrescrever || !num(base.valor) ? (total ? String(total) : base.valor) : base.valor };
  }

  function abrir(c: Contrato) {
    setEditando(c);
    setFrotaEscolhida("");
    const p = c.proposta_numero ? propostas[c.proposta_numero] : undefined;
    const turno = cobrancaDaProposta(p, 1)?.turno ?? 1;
    setTurnoSel(turno);
    const base: ContratoForm = {
      contratante: c.contratante || "",
      obra: c.obra || "",
      valor: Number(c.valor) ? String(c.valor) : "",
      data_inicio: dia(c.data_inicio),
      data_fim: dia(c.data_fim),
      ciclo_medicao: c.ciclo_medicao || "",
      observacoes: c.observacoes || "",
      equipamentos: c.equipamentos.map((e) => ({ ...e, equipamento_id: e.equipamento_id ? String(e.equipamento_id) : null })),
    };
    setForm(aplicarProposta(base, p, turno, false));
  }

  const campo = (chave: keyof Omit<ContratoForm, "equipamentos">, valor: string) => setForm((f) => (f ? { ...f, [chave]: valor } : f));
  const alterarEquip = (indice: number, chave: keyof EquipamentoContrato, valor: string) =>
    setForm((f) => (f ? { ...f, equipamentos: f.equipamentos.map((e, i) => (i === indice ? { ...e, [chave]: chave === "placa" ? valor.toUpperCase() : valor } : e)) } : f));

  /** Altera turno, valor da hora ou horas. Com valor da hora, recalcula o valor do equipamento e o total. */
  function alterarCobranca(indice: number, mudanca: Partial<EquipamentoContrato>) {
    setForm((f) => {
      if (!f) return f;
      const equipamentos = f.equipamentos.map((e, i) => {
        if (i !== indice) return e;
        const novo = { ...e, ...mudanca };
        const calculado = num(novo.valor_hora) * num(novo.horas);
        return calculado ? { ...novo, cobranca: "hora", valor: calculado.toFixed(2) } : novo;
      });
      const total = somaEquips(equipamentos);
      return { ...f, equipamentos, valor: total ? String(total) : f.valor };
    });
  }

  /** Trocar o turno puxa da proposta o valor da hora e a garantia daquele turno. */
  function alterarTurno(indice: number, turno: number) {
    const p = propostaDe(editando);
    const linha = p?.cobrancaModo === "hora" ? linhasComValor(p).find((l) => l.turno === turno) : undefined;
    alterarCobranca(indice, linha ? { turno, valor_hora: num(linha.vh), horas: String(num(linha.gar)), valor: String(valorLinha(linha)) } : { turno });
  }

  function adicionarDaFrota() {
    const item = frota.find((e) => String(e.id) === frotaEscolhida);
    if (!item || !form) return;
    const placa = String(item.placa).toUpperCase();
    if (form.equipamentos.some((e) => (e.placa || "").toUpperCase() === placa)) return avisoAtencao("Esta placa já está no contrato.");
    setForm(
      aplicarProposta(
        { ...form, equipamentos: [...form.equipamentos, { equipamento_id: String(item.id), origem: "frota", placa, tipo: item.tipo || "", modelo: [item.marca, item.modelo].filter(Boolean).join(" "), valor: "", horas: "" }] },
        propostaDe(editando),
        turnoSel,
        false,
      ),
    );
    setFrotaEscolhida("");
  }

  /** Salva o que está na tela e, com `aprovar`, já aprova na sequência (salvar e aprovar são um passo só). */
  async function salvar(aprovar = false) {
    if (!editando || !form || salvando) return;
    if (!nomeNoCadastro(nomesClientes, form.contratante)) return avisoErro("O contratante precisa ser um cliente do cadastro (evita divergência em medições e vendas).");
    if (aprovar && !confirm(`Salvar e aprovar o contrato ${editando.numero}? Depois de aprovado ele passa a gerar medições.`)) return;
    setSalvando(true);
    try {
      const salvo = await chamarApi<Contrato>(`/api/contratos/${editando.id}`, "PUT", { ...form, valor: Number(form.valor) || 0 });
      if (aprovar) {
        if (salvo?.status !== "completo") {
          // salvou, mas ainda faltam dados: continua aberto para completar
          setEditando(salvo ?? editando);
          await carregar();
          avisoAtencao(`Contrato salvo, mas não foi aprovado. Falta: ${(salvo?.pendencias ?? []).join(", ") || "completar os dados"}.`);
          return;
        }
        await chamarApi(`/api/contratos/${editando.id}`, "PATCH", { acao: "aprovar" });
      }
      setEditando(null);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o contrato."));
    } finally {
      setSalvando(false);
    }
  }

  async function acao(c: Contrato, tipo: "aprovar" | "reabrir" | "renovar" | "devolver" | "finalizar" | "reativar") {
    const mensagens = {
      finalizar: `Finalizar o contrato ${c.numero}? Ele deixa de gerar medições e alertas. Gere antes a medição do último período, se ainda faltar.`,
      reativar: `Reativar o contrato ${c.numero}?`,
      devolver: `Devolver o contrato ${c.numero} para a proposta ${c.proposta_numero ?? ""}? O contrato é apagado e a proposta volta para "Em análise", liberada para edição. Ao aprová-la de novo, um novo contrato é gerado.`,
      aprovar: `Aprovar o contrato ${c.numero}? Depois de aprovado ele passa a gerar medições.`,
      reabrir: `Desfazer a aprovação do contrato ${c.numero}? Ele deixa de gerar medições até ser aprovado de novo.`,
      renovar: `Criar um novo contrato a partir do ${c.numero}? O novo nasce como "dados incompletos" para você informar o novo período e valor.`,
    };
    if (!confirm(mensagens[tipo])) return;
    try {
      await chamarApi(`/api/contratos/${c.id}`, "PATCH", { acao: tipo });
      setEditando(null);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  async function excluir(c: Contrato) {
    if (!confirm(`Excluir o contrato ${c.numero}?${c.proposta_numero ? ` A proposta ${c.proposta_numero} volta para "Em análise".` : ""}`)) return;
    try {
      if (!(await deleteRegistro(`/api/contratos/${c.id}`))) return;
      setEditando(null);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  const travado = editando?.status === "aprovado" || editando?.status === "finalizado";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex"><Sidebar collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} /></div>
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuOpen(false)} />
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"><X className="h-5 w-5" /></button>
          </div>
        </div>
      )}
      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center gap-3 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden"><Menu className="h-5 w-5" /></button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold tracking-tight sm:text-2xl">Contratos</h1>
            <p className="text-sm text-muted-foreground">Apenas para informação e conhecimento do que ficou combinado na proposta</p>
          </div>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <Card>
            <CardContent className="pt-6">
              <div className="relative max-w-xl">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Buscar por número, contratante, obra ou placa..." value={busca} onChange={(e) => setBusca(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" />Contratos ({filtrados.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="contratos" nome="contrato" urlDe={(id) => `/api/contratos/${id}`} aoConcluir={() => carregar()} />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <CabecalhoSelecao selecao={selecao} ids={filtrados.map((x) => x.id)} />
                      <TableHead>Contrato</TableHead>
                      <TableHead>Contratante / Obra</TableHead>
                      <TableHead>Equipamentos</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Período do contrato</TableHead>
                      <TableHead>Período de medição</TableHead>
                      <TableHead>Situação</TableHead>
                      <TableHead>Criado por</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {carregando && <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">Carregando contratos...</TableCell></TableRow>}
                    {!carregando && filtrados.length === 0 && (
                      <TableRow><TableCell colSpan={9} className="py-8 text-center text-muted-foreground">Nenhum contrato. Eles são criados automaticamente quando uma proposta é aprovada.</TableCell></TableRow>
                    )}
                    {filtrados.map((c) => {
                      const s = situacao(c);
                      return (
                        <TableRow key={c.id}>
                          <CelulaSelecao selecao={selecao} id={c.id} />
                          <TableCell className="whitespace-nowrap font-medium text-primary">
                            {c.numero}
                            {c.proposta_numero && <span className="block text-xs font-normal text-muted-foreground">{c.proposta_numero}</span>}
                          </TableCell>
                          <TableCell className="text-sm">{c.contratante || "-"}{c.obra && <span className="block text-xs text-muted-foreground">{c.obra}</span>}</TableCell>
                          <TableCell className="text-xs">{c.equipamentos.map((e) => e.placa || "sem placa").join(", ") || "-"}</TableCell>
                          <TableCell className="whitespace-nowrap">{Number(c.valor) ? formatCurrency(Number(c.valor)) : "-"}{propostaDe(c) && <span className="block text-xs text-muted-foreground">{textoModo(propostaDe(c))}</span>}
                            {resumoHora(c.equipamentos).map((t) => <span key={t} className="block text-xs text-muted-foreground">{t}</span>)}</TableCell>
                          <TableCell className="whitespace-nowrap text-sm">{c.data_inicio ? `${formatDate(c.data_inicio)} a ${c.data_fim ? formatDate(c.data_fim) : "—"}` : "-"}</TableCell>
                          <TableCell className="text-sm">{c.ciclo_medicao || "-"}</TableCell>
                          <TableCell>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.cor}`}>{s.texto}</span>
                            {!c.vencido && c.status !== "aprovado" && c.status !== "finalizado" && c.pendencias.length > 0 && <span className="mt-1 block text-xs text-muted-foreground">Falta: {c.pendencias.join(", ")}</span>}
                            {c.vencido && c.status !== "finalizado" && <span className="mt-1 block text-xs text-red-700">Combine um novo contrato: não gera mais medições.</span>}
                          </TableCell>
                          <TableCell><AutoriaCelula autoria={autoria[String(c.id)]} /></TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {(c.status === "aprovado" || (c.vencido && c.status !== "finalizado")) && (
                                <Button size="sm" variant="outline" onClick={() => acao(c, "finalizar")}>Finalizar</Button>
                              )}
                              {c.vencido && (
                                <Button size="sm" variant="outline" onClick={() => acao(c, "renovar")}><FilePlus2 className="mr-1 h-4 w-4" />Novo contrato</Button>
                              )}
                              <Button size="sm" variant="outline" onClick={() => abrir(c)}>{c.status === "aprovado" || c.status === "finalizado" ? "Ver" : "Completar"}</Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={!!editando} onOpenChange={(aberto) => !aberto && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Contrato {editando?.numero}</DialogTitle>
            <DialogDescription>
              {editando?.proposta_numero ? `Gerado pela proposta ${editando.proposta_numero}. ` : ""}Complete os dados para o contrato poder ser aprovado.
              {editando?.status === "finalizado" && " Contrato finalizado: reative para editar."}
              {editando?.status === "aprovado" && " Contrato aprovado (assinado) não pode ser alterado: desfaça a aprovação para editar."}
            </DialogDescription>
          </DialogHeader>
          {form && editando && (
            <div className="space-y-4">
              {/* Contrato aprovado (assinado) fica só para leitura até desfazer a aprovação. */}
              <fieldset disabled={travado} className="min-w-0 space-y-4">

              {editando.vencido && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">O período deste contrato venceu. Combine um novo contrato com o cliente; este não gera mais medições.</p>}
              {(() => {
                const p = propostaDe(editando);
                const cob = cobrancaDaProposta(p, turnoSel);
                if (!p || !cob) return editando.proposta_numero ? <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">Não foi possível carregar a cobrança da proposta {editando.proposta_numero}. Informe os valores manualmente.</p> : null;
                const linhas = linhasComValor(p);
                return (
                  <div className="space-y-3 rounded-lg border border-brand/30 bg-brand-soft/50 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">Cobrança da proposta {p.numero}</p>
                        <p className="text-sm font-semibold">{textoModo(p)}{p.pagamento ? <span className="font-normal text-muted-foreground"> · Pagamento: {p.pagamento}</span> : null}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {cob.modo === "hora" && linhas.length > 1 && (
                          <select className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={cob.turno} onChange={(e) => setTurnoSel(Number(e.target.value))}>
                            {linhas.map((l) => <option key={l.turno} value={l.turno}>{l.turno} turno{l.turno > 1 ? "s" : ""}</option>)}
                          </select>
                        )}
                        <Button size="sm" variant="outline" onClick={() => setForm((f) => (f ? aplicarProposta(f, p, turnoSel, true) : f))}><RotateCcw className="mr-1 h-4 w-4" />Recalcular pela proposta</Button>
                      </div>
                    </div>
                    {cob.modo === "hora" ? (
                      <div className="grid grid-cols-4 gap-2 text-sm">
                        <span className="text-xs font-semibold text-muted-foreground">Turno</span><span className="text-xs font-semibold text-muted-foreground">Valor da hora</span><span className="text-xs font-semibold text-muted-foreground">Garantia</span><span className="text-xs font-semibold text-muted-foreground">Valor mensal</span>
                        {linhas.map((l) => (
                          <div key={l.turno} className={"col-span-4 grid grid-cols-4 gap-2 rounded px-1 " + (l.turno === cob.turno ? "bg-white font-semibold" : "")}>
                            <span>{l.turno}</span><span>{formatCurrency(num(l.vh))}</span><span>{num(l.gar)} h</span><span>{formatCurrency(valorLinha(l))}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm">{cob.turno} turno{cob.turno > 1 ? "s" : ""} · valor mensal fechado de <strong>{formatCurrency(cob.valor)}</strong> por equipamento</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {cob.modo === "hora"
                        ? "Cada equipamento recebe " + formatCurrency(cob.valor) + " (valor da hora × garantia) e " + cob.horas + " h previstas. O total do contrato é a soma dos equipamentos."
                        : "Cada equipamento recebe o valor mensal fechado. O total do contrato é a soma dos equipamentos."}
                    </p>
                  </div>
                );
              })()}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Contratante *</Label><NomeCadastroInput fontes={["clientes"]} value={form.contratante} onChange={(v) => campo("contratante", v)} aviso="Contratante não encontrado no cadastro de clientes." /></div>
                <div className="space-y-2"><Label>Obra</Label><Input value={form.obra} onChange={(e) => campo("obra", e.target.value)} /></div>
                <div className="space-y-2"><Label>Valor (R$) *</Label><InputMoeda value={form.valor} onValueChange={(v) => campo("valor", v)} /></div>
                <div className="space-y-2">
                  <Label>Período de medição *</Label>
                  <Input list="ciclos-medicao" value={form.ciclo_medicao} maxLength={50} onChange={(e) => campo("ciclo_medicao", e.target.value)} placeholder="Ex.: 01 a 30/31" />
                  <datalist id="ciclos-medicao">{CICLOS.map((c) => <option key={c} value={c} />)}</datalist>
                </div>
                <div className="space-y-2"><Label>Início do contrato *</Label><Input type="date" value={form.data_inicio} onChange={(e) => campo("data_inicio", e.target.value)} /></div>
                <div className="space-y-2"><Label>Fim do contrato *</Label><Input type="date" value={form.data_fim} onChange={(e) => campo("data_fim", e.target.value)} /></div>
              </div>

              <div className="space-y-2 rounded-lg border border-border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Equipamentos do contrato *</Label>
                  <div className="flex flex-wrap gap-2">
                    <select className="h-8 rounded-md border border-input bg-background px-2 text-sm" value={frotaEscolhida} onChange={(e) => setFrotaEscolhida(e.target.value)}>
                      <option value="">Escolher da frota...</option>
                      {frota.map((e) => <option key={String(e.id)} value={String(e.id)}>{e.placa} — {[e.tipo, e.marca, e.modelo].filter(Boolean).join(" ")}</option>)}
                    </select>
                    <Button size="sm" variant="outline" disabled={!frotaEscolhida} onClick={adicionarDaFrota}><Plus className="mr-1 h-4 w-4" />Da frota</Button>
                    <Button size="sm" variant="outline" onClick={() => setForm({ ...form, equipamentos: [...form.equipamentos, { origem: "manual", placa: "", modelo: "", tipo: "", valor: "", horas: "" }] })}><Plus className="mr-1 h-4 w-4" />Manual</Button>
                  </div>
                </div>
                {form.equipamentos.length === 0 && <p className="text-sm text-muted-foreground">Nenhum equipamento. Adicione da frota ou manualmente.</p>}
                {form.equipamentos.map((e, i) => (
                  <div key={i} className="space-y-2 border-b border-border pb-3">
                    <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-2">
                      <Input placeholder="Placa" aria-label="Placa" value={e.placa || ""} maxLength={20} readOnly={e.origem === "frota"} onChange={(ev) => alterarEquip(i, "placa", ev.target.value)} />
                      <Input placeholder="Modelo do equipamento" aria-label="Modelo" value={e.modelo || ""} onChange={(ev) => alterarEquip(i, "modelo", ev.target.value)} />
                      <Input placeholder="Tipo do equipamento" aria-label="Tipo" value={e.tipo || ""} onChange={(ev) => alterarEquip(i, "tipo", ev.target.value)} />
                      <Button size="sm" variant="outline" aria-label="Remover equipamento" onClick={() => setForm({ ...form, equipamentos: form.equipamentos.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Turno
                        <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm font-normal text-foreground" value={e.turno ?? ""} onChange={(ev) => alterarTurno(i, Number(ev.target.value))}>
                          <option value="" disabled>Selecione...</option>
                          {[1, 2, 3].map((t) => <option key={t} value={t}>{t} turno{t > 1 ? "s" : ""}</option>)}
                        </select>
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Valor da hora
                        <InputMoeda value={e.valor_hora ?? ""} onValueChange={(v) => alterarCobranca(i, v ? { valor_hora: v } : { valor_hora: 0, cobranca: "fechado" })} />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Horas previstas
                        <Input type="number" min="0" step="0.01" placeholder="Horas" title={Number(e.horas) > 0 ? `Consumidas: ${e.horas_consumidas ?? 0} h · Saldo: ${(Number(e.horas) - (e.horas_consumidas ?? 0)).toLocaleString("pt-BR")} h` : "Horas previstas em contrato"} value={e.horas ?? ""} onChange={(ev) => alterarCobranca(i, { horas: ev.target.value })} />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-muted-foreground">Valor mensal
                        <InputMoeda value={e.valor ?? ""} onValueChange={(v) => alterarCobranca(i, { valor: v, valor_hora: 0, cobranca: "fechado" })} />
                      </label>
                    </div>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">Com valor da hora, o valor mensal é calculado por valor da hora × horas; digitar o valor mensal passa o equipamento para valor fechado. Cada equipamento precisa de placa, modelo, tipo e valor. As horas previstas formam o saldo: a medição que passar dele gera um alerta. Equipamentos da frota trazem esses dados do cadastro.</p>
              </div>

              <div className="space-y-2">
                <Label>Observações</Label>
                <textarea className="min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.observacoes} onChange={(e) => campo("observacoes", e.target.value)} />
              </div>

              </fieldset>

              {editando.status === "aprovado" && editando.aprovado_por && (
                <p className="text-xs text-muted-foreground">Aprovado por {editando.aprovado_por}{editando.aprovado_em ? ` em ${new Date(editando.aprovado_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : ""}.</p>
              )}

              <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
                <div className="flex flex-wrap gap-2">
                  {!travado && <Button variant="outline" onClick={() => excluir(editando)}><Trash2 className="mr-1 h-4 w-4" />Excluir</Button>}
                  {!travado && editando.proposta_numero && (
                    <Button variant="outline" onClick={() => acao(editando, "devolver")}><Undo2 className="mr-1 h-4 w-4" />Devolver para proposta</Button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {editando.status === "finalizado" && <Button variant="outline" onClick={() => acao(editando, "reativar")}><RotateCcw className="mr-1 h-4 w-4" />Reativar</Button>}
                  {editando.status === "aprovado" && <Button onClick={() => acao(editando, "finalizar")}>Finalizar contrato</Button>}
                  {editando.status === "aprovado" && <Button variant="outline" onClick={() => acao(editando, "reabrir")}><RotateCcw className="mr-1 h-4 w-4" />Desfazer aprovação</Button>}
                  <Button variant="outline" onClick={() => setEditando(null)}>{travado ? "Fechar" : "Cancelar"}</Button>
                  {!travado && <Button variant="outline" onClick={() => salvar()} disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button>}
                  {!travado && <Button onClick={() => salvar(true)} disabled={salvando}><BadgeCheck className="mr-1 h-4 w-4" />{salvando ? "Salvando..." : "Salvar e aprovar"}</Button>}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
