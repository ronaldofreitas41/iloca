"use client";

import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { useEffect, useMemo, useState } from "react";
import { Download, Menu, Printer, RefreshCw, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, dataCurta } from "@/lib/utils";
import { montarRelatorioPendencias } from "@/lib/relatorio-pendencias";
import type { ColunaRelatorio, EmpresaRelatorio, Relatorio, LinhaRelatorio } from "@/lib/types";

const ROTULOS: Record<string, string> = {
  faturamento: "Faturamento por período",
  "lucro-empresa": "Resultado por empresa",
  "lucro-parceiros": "Resultado sobre parceiros",
  "despesa-placa": "Despesas por placa",
  "a-pagar": "A pagar por período",
  "a-receber": "A receber por período",
  "pagar-receber": "Pagar e receber (juntos)",
  estoque: "Estoque com custo",
  "estoque-sem-custo": "Estoque sem custo",
  "pneus-estoque": "Pneus em estoque (posição atual)",
  pneus: "Pneus (entradas e saídas no período)",
  "resultado-placa": "Resultado por placa",
  clientes: "Clientes",
  parceiros: "Parceiros",
  pendencias: "Pendências (posição atual)",
  frota: "Frota (posição atual)",
  "historico-manutencao": "Histórico de manutenção",
};
// Cada relatório é gerado pelo serviço que guarda os dados dele (o front só escolhe a rota).
const ORIGEM: Record<string, "financeiro" | "operacao" | "cadastros" | "alertas"> = {
  faturamento: "operacao",
  "lucro-parceiros": "operacao",
  "resultado-placa": "operacao",
  "despesa-placa": "financeiro",
  "a-pagar": "financeiro",
  "a-receber": "financeiro",
  "pagar-receber": "financeiro",
  "lucro-empresa": "financeiro",
  clientes: "financeiro",
  parceiros: "financeiro",
  estoque: "cadastros",
  "estoque-sem-custo": "cadastros",
  "pneus-estoque": "cadastros",
  pneus: "cadastros",
  frota: "cadastros",
  pendencias: "alertas",
  "historico-manutencao": "operacao",
};
// Relatórios por placa: têm o filtro de placa e o simplificado soma por placa.
const POR_PLACA = new Set(["despesa-placa", "resultado-placa", "historico-manutencao"]);
// Colunas que só fazem sentido no simplificado (contagem por grupo).
const SO_SIMPLIFICADO = new Set(["qtd_os"]);
// Relatórios que mostram a posição atual, sem usar o período.
const SEM_PERIODO = new Set(["estoque", "estoque-sem-custo", "pneus-estoque", "pendencias", "frota"]);

function formatar(coluna: ColunaRelatorio, valor: string | number | null) {
  if (valor === null || valor === undefined || valor === "") return "-";
  if (coluna.tipo === "moeda") return formatCurrency(Number(valor));
  if (coluna.tipo === "data") return dataCurta(String(valor), "");
  return String(valor);
}

/** Resultado por placa: receita das medições (operação) menos as despesas lançadas com a placa (financeiro). */
function montarResultadoPlaca(receita: Relatorio, despesa: Relatorio): Relatorio {
  const placas = new Map<string, { receita: number; despesa: number }>();
  const item = (p: string) => placas.get(p) ?? placas.set(p, { receita: 0, despesa: 0 }).get(p)!;
  for (const l of receita.linhas) item(String(l.placa)).receita += Number(l.valor || 0);
  for (const l of despesa.linhas) item(String(l.placa)).despesa += Number(l.valor || 0);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const linhas: LinhaRelatorio[] = [...placas.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([placa, v]) => ({ placa, receita: r2(v.receita), despesa: r2(v.despesa), resultado: r2(v.receita - v.despesa) }));
  const somar = ["receita", "despesa", "resultado"];
  const totais = Object.fromEntries(somar.map((c) => [c, r2(linhas.reduce((t, l) => t + Number(l[c]), 0))]));
  return {
    titulo: "Resultado por placa (receita das medições − despesas)",
    colunas: [
      { chave: "placa", rotulo: "Placa", tipo: "texto" },
      { chave: "receita", rotulo: "Receita", tipo: "moeda" },
      { chave: "despesa", rotulo: "Despesas", tipo: "moeda" },
      { chave: "resultado", rotulo: "Resultado", tipo: "moeda" },
    ],
    linhas,
    totais,
    somar,
  } as Relatorio;
}

function hojeIso() {
  return new Date().toISOString().slice(0, 10);
}

export function Relatorios() {
  const [tipos, setTipos] = useState<string[]>([]);
  const [tipo, setTipo] = useState("");
  const [empresas, setEmpresas] = useState<EmpresaRelatorio[]>([]);
  const [empresa, setEmpresa] = useState("");
  const [placa, setPlaca] = useState("");
  const [modo, setModo] = useState<"simplificado" | "detalhado">("detalhado");
  const [inicio, setInicio] = useState(() => `${hojeIso().slice(0, 8)}01`);
  const [fim, setFim] = useState(hojeIso);
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [placasFrota, setPlacasFrota] = useState<string[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const respostaEmpresas = await fetch("/api/empresas/emitentes");
        // só os relatórios liberados em Permissões ("rel:<tipo>"); o servidor confere de novo
        const usuario = usuarioLogado();
        const lista = Object.keys(ORIGEM).filter((t) => usuarioPode(usuario, `rel:${t}`));
        setTipos(lista);
        setTipo((atual) => atual || lista[0] || "");
        if (lista.length === 0) setErro("Nenhum relatório liberado para o seu usuário. Peça ao administrador em Permissões.");
        const dadosEmpresas = await respostaEmpresas.json();
        setEmpresas(Array.isArray(dadosEmpresas) ? dadosEmpresas : dadosEmpresas.data || []);
        // placas da frota para escolher no filtro (sem acesso à frota, a placa ainda pode ser digitada)
        const respostaFrota = await fetch("/api/equipamentos").catch(() => null);
        const frota = respostaFrota?.ok ? await respostaFrota.json() : null;
        const lista2 = Array.isArray(frota) ? frota : frota?.data || [];
        // implementos entram pelo código automático (IMP-000001), que é a "placa" das OS de implemento
        const respostaImpl = await fetch("/api/implementos").catch(() => null);
        const impl = respostaImpl?.ok ? await respostaImpl.json().catch(() => null) : null;
        const codigos = (Array.isArray(impl) ? impl : impl?.data || []).map((i: { numero?: string }) => i.numero || "").filter((n: string) => /^IMP-\d+$/.test(n));
        setPlacasFrota([...new Set<string>([...lista2.map((e: { placa?: string }) => (e.placa || "").toUpperCase()).filter(Boolean), ...codigos])].sort());
      } catch (e) {
        setErro(e instanceof Error ? e.message : "Não foi possível carregar os relatórios.");
      }
    })();
  }, []);

  async function gerar() {
    if (!tipo) return;
    setCarregando(true);
    setErro("");
    try {
      const params = new URLSearchParams({ tipo, inicio, fim });
      if (empresa) params.set("empresa", empresa);
      if (POR_PLACA.has(tipo) && placa.trim()) params.set("placa", placa.trim());
      // pendências juntam dados de vários serviços: vêm prontas do painel Gestão à vista
      const painel = ORIGEM[tipo] === "alertas";
      if (tipo === "resultado-placa") {
        const [rr, rd] = await Promise.all([fetch(`/api/relatorios-operacao?${params}`), fetch(`/api/relatorios-financeiro?${params}`)]);
        const [receita, despesa] = [await rr.json(), await rd.json()];
        if (!rr.ok || !rd.ok) throw new Error((!rr.ok ? receita.error : despesa.error) || "Não foi possível gerar o relatório.");
        const filtro = placa.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
        if (filtro) receita.linhas = receita.linhas.filter((l: LinhaRelatorio) => l.placa === filtro);
        setRelatorio(montarResultadoPlaca(receita, despesa));
        return;
      }
      const resposta = await fetch(painel ? "/api/pendencias" : `/api/relatorios-${ORIGEM[tipo]}?${params}`);
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.error || "Não foi possível gerar o relatório.");
      setRelatorio(painel ? montarRelatorioPendencias(dados) : dados);
    } catch (e) {
      setRelatorio(null);
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o relatório.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    if (tipo && inicio && fim) gerar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo, empresa, placa]);

  // Simplificado: uma linha por empresa (ou por placa) com os totais das colunas numéricas.
  const grupo = POR_PLACA.has(tipo) ? "placa" : "empresa";
  const rotuloGrupo = grupo === "placa" ? "Placa" : "Empresa";
  const exibicao = useMemo(() => {
    if (!relatorio) return null;
    if (modo === "detalhado") return { colunas: relatorio.colunas.filter((c) => !SO_SIMPLIFICADO.has(c.chave)), linhas: relatorio.linhas };
    const grupos = new Map<string, LinhaRelatorio>();
    for (const linha of relatorio.linhas) {
      const nome = String(linha[grupo] ?? "Geral");
      const atual = grupos.get(nome) ?? { [grupo]: nome, ...Object.fromEntries(relatorio.somar.map((c) => [c, 0])) };
      for (const c of relatorio.somar) atual[c] = Math.round((Number(atual[c]) + Number(linha[c] || 0)) * 100) / 100;
      grupos.set(nome, atual);
    }
    const colunas: ColunaRelatorio[] = [
      { chave: grupo, rotulo: rotuloGrupo, tipo: "texto" },
      ...relatorio.colunas.filter((c) => relatorio.somar.includes(c.chave)),
    ];
    return { colunas, linhas: [...grupos.values()] };
  }, [relatorio, modo, grupo, rotuloGrupo]);

  function exportarCsv() {
    if (!exibicao || !relatorio) return;
    const escapar = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const linhas = [
      exibicao.colunas.map((c) => escapar(c.rotulo)).join(";"),
      ...exibicao.linhas.map((l) => exibicao.colunas.map((c) => escapar(c.tipo === "moeda" ? Number(l[c.chave] || 0).toFixed(2).replace(".", ",") : l[c.chave])).join(";")),
    ];
    const blob = new Blob(["﻿" + linhas.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio-${tipo}-${inicio}-${fim}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const nomeEmpresa = empresas.find((e) => String(e.id) === empresa)?.nome;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex print:hidden"><Sidebar collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} /></div>
      {menuOpen && <div className="fixed inset-0 z-50 flex md:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} /><div className="relative z-10 flex h-full"><Sidebar onClose={() => setMenuOpen(false)} /><button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"><X className="h-5 w-5" /></button></div></div>}
      <div className={`min-h-screen transition-[padding-left] duration-300 print:pl-0 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9 print:hidden">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden"><Menu className="h-4 w-4" /></button>
            <h1 className="text-lg font-bold sm:text-2xl">Relatórios</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={gerar} disabled={carregando || !tipo}><RefreshCw className="mr-2 h-4 w-4" />{carregando ? "Gerando..." : "Gerar"}</Button>
            <Button variant="outline" size="sm" onClick={() => window.print()} disabled={!relatorio}><Printer className="mr-2 h-4 w-4" />Imprimir</Button>
            <Button variant="outline" size="sm" onClick={exportarCsv} disabled={!relatorio}><Download className="mr-2 h-4 w-4" />CSV</Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-9">
          {erro && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{erro}</div>}

          <Card className="print:hidden">
            <CardContent className="grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-5">
              <div className="space-y-1 lg:col-span-2">
                <Label htmlFor="rel-tipo">Relatório</Label>
                <select id="rel-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  {tipos.map((t) => <option key={t} value={t}>{ROTULOS[t] ?? t}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="rel-empresa">Empresa</Label>
                <select id="rel-empresa" value={empresa} onChange={(e) => setEmpresa(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Todas</option>
                  {empresas.map((e) => <option key={String(e.id)} value={String(e.id)}>{e.nome}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="rel-modo">Visão</Label>
                <select id="rel-modo" value={modo} onChange={(e) => setModo(e.target.value as "simplificado" | "detalhado")} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="detalhado">Detalhado</option>
                  <option value="simplificado">Simplificado (por {rotuloGrupo.toLowerCase()})</option>
                </select>
              </div>
              {POR_PLACA.has(tipo) ? (
                <div className="space-y-1">
                  <Label htmlFor="rel-placa">Placa</Label>
                  {placasFrota.length ? (
                    <select id="rel-placa" value={placa} onChange={(e) => setPlaca(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">Todas</option>
                      {placa && !placasFrota.includes(placa) && <option value={placa}>{placa}</option>}
                      {placasFrota.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  ) : (
                    // sem acesso à lista da frota: a placa é digitada (gera ao sair do campo ou com Enter)
                    <Input id="rel-placa" placeholder="Todas" defaultValue={placa} onBlur={(e) => setPlaca(e.target.value.toUpperCase().trim())} onKeyDown={(e) => e.key === "Enter" && setPlaca(e.currentTarget.value.toUpperCase().trim())} />
                  )}
                </div>
              ) : <div className="hidden lg:block" />}
              {!SEM_PERIODO.has(tipo) && <>
                <div className="space-y-1"><Label htmlFor="rel-inicio">De</Label><Input id="rel-inicio" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} /></div>
                <div className="space-y-1"><Label htmlFor="rel-fim">Até</Label><Input id="rel-fim" type="date" value={fim} onChange={(e) => setFim(e.target.value)} /></div>
              </>}
            </CardContent>
          </Card>

          {relatorio && exibicao && (
            <Card>
              <CardHeader>
                <CardTitle>{relatorio.titulo}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {SEM_PERIODO.has(tipo) ? "Posição atual" : `${dataCurta(inicio, "")} a ${dataCurta(fim, "")}`}
                  {" · "}{nomeEmpresa ?? "Todas as empresas"}{POR_PLACA.has(tipo) ? ` · ${placa ? `Placa ${placa}` : "Todas as placas"}` : ""}{" · "}{modo === "detalhado" ? "Detalhado" : "Simplificado"}
                </p>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>{exibicao.colunas.map((c) => <TableHead key={c.chave} className={c.tipo === "moeda" || c.tipo === "numero" ? "text-right" : ""}>{c.rotulo}</TableHead>)}</TableRow>
                    </TableHeader>
                    <TableBody>
                      {exibicao.linhas.map((linha, i) => (
                        <TableRow key={i}>{exibicao.colunas.map((c) => <TableCell key={c.chave} className={c.tipo === "moeda" || c.tipo === "numero" ? "text-right tabular-nums" : ""}>{formatar(c, linha[c.chave])}</TableCell>)}</TableRow>
                      ))}
                      {exibicao.linhas.length > 0 && (
                        <TableRow className="font-bold">
                          {exibicao.colunas.map((c, i) => (
                            <TableCell key={c.chave} className={c.tipo === "moeda" || c.tipo === "numero" ? "text-right tabular-nums" : ""}>
                              {i === 0 ? "Total" : relatorio.somar.includes(c.chave) ? formatar(c, relatorio.totais[c.chave]) : ""}
                            </TableCell>
                          ))}
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                  {exibicao.linhas.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum registro no período.</p>}
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}
