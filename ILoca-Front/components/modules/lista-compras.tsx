"use client";

import { NomeCadastroInput, useNomesCadastro, nomeNoCadastro } from "@/components/ui/nome-cadastro-input";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileText, Menu, Plus, RotateCcw, ShoppingCart, Trash2, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteRegistro,
  formatDate,
  hojeISO,
  chamarApi,
  mensagemErro,
  avisoAtencao,
  avisoErro,
  formatarTelefone,
} from "@/lib/utils";
import type { ItemCompra } from "@/lib/types";
import { gerarPdfListaCompras } from "@/lib/pdf/pdfListaCompras";
import { escolherOrientacaoPdf } from "@/lib/pdf/orientacao";
import { BarraSelecaoLote, CaixaSelecao, SelecionarTodos, useSelecaoLote } from "@/components/ui/selecao-lote";

const SEM_FORNECEDOR = "Sem fornecedor";
const vazio = { quantidade: "1", descricao: "", data: hojeISO(), fornecedor: "", vendedor: "", telefone: "" };

/** Lista de compras: itens a comprar agrupados por fornecedor; "Compra realizada" tira o item da lista de pendentes. */
export function ListaCompras() {
  const [itens, setItens] = useState<ItemCompra[]>([]);
  const [mostrarCompradas, setMostrarCompradas] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(vazio);
  const [salvando, setSalvando] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  async function carregar() {
    try {
      const res = await fetch("/api/lista-compras", { credentials: "include" });
      const dados = await res.json();
      setItens(Array.isArray(dados) ? dados : Array.isArray(dados?.data) ? dados.data : []);
    } catch (erro) {
      console.error("Erro ao carregar lista de compras:", erro);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const grupos = useMemo(() => {
    const visiveis = itens.filter((i) => (mostrarCompradas ? true : i.status !== "comprada"));
    const mapa = new Map<string, ItemCompra[]>();
    for (const i of visiveis) {
      const chave = i.fornecedor?.trim() || SEM_FORNECEDOR;
      mapa.set(chave, [...(mapa.get(chave) ?? []), i]);
    }
    return [...mapa.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [itens, mostrarCompradas]);
  const idsVisiveis = useMemo(() => grupos.flatMap(([, lista]) => lista.map((i) => i.id)), [grupos]);
  const selecao = useSelecaoLote(idsVisiveis);

  const pendentes = itens.filter((i) => i.status !== "comprada").length;

  /** O relatório leva o que está na tela: com "Mostrar já comprados" marcado, eles também saem. */
  async function relatorio(selecionados: [string, ItemCompra[]][]) {
    const orientacao = await escolherOrientacaoPdf({ empresa: true });
    if (!orientacao) return;
    try {
      await gerarPdfListaCompras(selecionados, orientacao);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível gerar o relatório."));
    }
  }

  async function salvar() {
    if (!form.descricao.trim()) return avisoAtencao("Informe a descrição do item.");
    if (!(Number(form.quantidade.replace(",", ".")) > 0)) return avisoAtencao("Informe a quantidade.");
    setSalvando(true);
    try {
      await chamarApi("/api/lista-compras", "POST", {
        quantidade: Number(form.quantidade.replace(",", ".")),
        descricao: form.descricao.trim(),
        data: form.data || null,
        fornecedor: form.fornecedor.trim(),
        vendedor: form.vendedor.trim(),
        telefone: form.telefone,
      });
      setDialogOpen(false);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o item."));
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatus(item: ItemCompra, desfazer: boolean) {
    try {
      await chamarApi(`/api/lista-compras/${item.id}/${desfazer ? "reabrir" : "comprada"}`, "POST", {});
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  async function excluir(item: ItemCompra) {
    try {
      if (await deleteRegistro(`/api/lista-compras/${item.id}`)) await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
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
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              className="rounded-xl border border-border bg-card p-2 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-bold tracking-tight sm:text-2xl">Lista de Compras</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => relatorio(grupos)} disabled={grupos.length === 0}>
              <FileText className="mr-2 h-4 w-4" />
              Relatório geral
            </Button>
            <Button
              onClick={() => {
                setForm({ ...vazio, data: hojeISO() });
                setDialogOpen(true);
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Novo item
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {pendentes} item(ns) a comprar. Agrupados por fornecedor.
            </p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={mostrarCompradas} onChange={(e) => setMostrarCompradas(e.target.checked)} />
              Mostrar já comprados
            </label>
          </div>

          <BarraSelecaoLote selecao={selecao} modulo="lista_compras" nome="item" nomePlural="itens" urlDe={(id) => `/api/lista-compras/${id}`} aoConcluir={() => carregar()} />
          {grupos.length > 0 && <SelecionarTodos selecao={selecao} ids={idsVisiveis} />}

          {grupos.length === 0 && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">Nenhum item na lista de compras.</CardContent>
            </Card>
          )}

          {grupos.map(([fornecedor, lista]) => (
            <Card key={fornecedor}>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShoppingCart className="h-4 w-4 text-primary" />
                  {fornecedor} ({lista.length})
                </CardTitle>
                <Button size="sm" variant="outline" onClick={() => relatorio([[fornecedor, lista]])}>
                  <FileText className="mr-1 h-4 w-4" />
                  Relatório
                </Button>
              </CardHeader>
              <CardContent>
                <ul className="divide-y divide-border">
                  {lista.map((item) => {
                    const comprada = item.status === "comprada";
                    return (
                      <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                        <div className={`flex items-start gap-2 ${comprada ? "text-muted-foreground line-through" : ""}`}>
                          <CaixaSelecao selecao={selecao} id={item.id} rotulo={item.descricao} className="mt-0.5" />
                          <div>
                          <strong>{Number(item.quantidade)}x</strong> {item.descricao}
                          <span className="ml-2 text-xs text-muted-foreground">{formatDate(item.data)}</span>
                          {(item.vendedor || item.telefone) && (
                            <span className="block text-xs text-muted-foreground">
                              {[item.vendedor && `Vendedor: ${item.vendedor}`, item.telefone && `Tel: ${item.telefone}`].filter(Boolean).join(" · ")}
                            </span>
                          )}
                          {comprada && item.comprado_por && (
                            <span className="ml-2 text-xs no-underline">comprado por {item.comprado_por}</span>
                          )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {comprada ? (
                            <Button size="sm" variant="outline" onClick={() => alterarStatus(item, true)}>
                              <RotateCcw className="mr-1 h-4 w-4" />
                              Reabrir
                            </Button>
                          ) : (
                            <Button size="sm" onClick={() => alterarStatus(item, false)}>
                              <CheckCircle2 className="mr-1 h-4 w-4" />
                              Compra realizada
                            </Button>
                          )}
                          <Button size="icon" variant="ghost" aria-label="Excluir item" onClick={() => excluir(item)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          ))}
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg border-border bg-card">
          <DialogHeader>
            <DialogTitle>Novo item de compra</DialogTitle>
            <DialogDescription>Informe o que precisa ser comprado e de qual fornecedor.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="lc-qtd">Quant.</Label>
                <Input id="lc-qtd" inputMode="decimal" value={form.quantidade} onChange={(e) => setForm({ ...form, quantidade: e.target.value })} />
              </div>
              <div className="col-span-2 space-y-2">
                <Label htmlFor="lc-data">Data</Label>
                <Input id="lc-data" type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lc-desc">Descrição</Label>
              <Input id="lc-desc" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lc-forn">Fornecedor</Label>
              <NomeCadastroInput id="lc-forn" fontes={["fornecedores"]} value={form.fornecedor} onChange={(v) => setForm({ ...form, fornecedor: v })} aviso="Fornecedor não encontrado no cadastro. Confira o nome (a lista agrupa por fornecedor)." />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lc-vend">Vendedor</Label>
                <Input id="lc-vend" maxLength={150} value={form.vendedor} onChange={(e) => setForm({ ...form, vendedor: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lc-tel">Tel</Label>
                <Input id="lc-tel" type="tel" inputMode="numeric" placeholder="(00) 00000-0000" value={form.telefone} onChange={(e) => setForm({ ...form, telefone: formatarTelefone(e.target.value) })} />
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
