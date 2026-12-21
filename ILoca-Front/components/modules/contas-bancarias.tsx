"use client";

import { useEffect, useState } from "react";
import { Edit, Landmark, Menu, Plus, Search, Trash2, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import { Label } from "@/components/ui/label";
import { PageSizeSelect, PaginationControls } from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ContasBancarias } from "@/lib/types";
import { avisoAtencao, avisoErro, chamarApi, deleteRegistro, formatCurrency, mensagemErro, paginate } from "@/lib/utils";

const VAZIO = { nome: "", banco: "", agencia: "", conta: "", tipo: "Corrente", saldo: "0.00", saldo_polpanca: "0.00", fluxo: true };

/** Cadastro das contas bancárias da empresa (nome, banco, agência, conta, tipo e saldo inicial). */
export function ContasBancariasCadastro() {
  const [contas, setContas] = useState<ContasBancarias[]>([]);
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [editando, setEditando] = useState<ContasBancarias | null>(null);
  const [form, setForm] = useState(VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [excluindoId, setExcluindoId] = useState<string | number | null>(null);
  const [acerto, setAcerto] = useState<ContasBancarias | null>(null);
  const [acertoSaldo, setAcertoSaldo] = useState("");
  const [acertoMotivo, setAcertoMotivo] = useState("");
  const [acertoSenha, setAcertoSenha] = useState("");
  const [acertando, setAcertando] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);

  async function carregar() {
    try {
      const res = await fetch("/api/contas-bancarias", { credentials: "include" });
      const dados = await res.json();
      setContas(Array.isArray(dados) ? dados : Array.isArray(dados?.data) ? dados.data : []);
    } catch (erro) {
      console.error("Erro ao carregar contas bancárias:", erro);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const termo = busca.toLowerCase();
  const filtradas = contas.filter((c) =>
    [c.nome, c.banco, c.agencia, c.conta].some((v) => (v ?? "").toLowerCase().includes(termo)),
  );
  const { sortedItems, sortKey, sortDirection, toggleSort } = useSortableData(filtradas);
  const visiveis = paginate(sortedItems, pagina, porPagina);
  const selecao = useSelecaoLote(sortedItems.map((x) => x.id));
  const saldoTotal = contas.reduce((soma, c) => soma + (Number(c.saldo) || 0) + (Number(c.saldo_polpanca) || 0), 0);

  useEffect(() => {
    setPagina(1);
  }, [busca, porPagina]);

  const abrirNova = () => {
    setEditando(null);
    setForm(VAZIO);
    setDialogAberto(true);
  };

  const abrirEdicao = (c: ContasBancarias) => {
    setEditando(c);
    setForm({
      nome: c.nome || "",
      banco: c.banco || "",
      agencia: c.agencia || "",
      conta: c.conta || "",
      tipo: c.tipo || "Corrente",
      saldo: c.saldo ? String(c.saldo) : "0",
      saldo_polpanca: c.saldo_polpanca ? String(c.saldo_polpanca) : "0",
      fluxo: c.fluxo ?? true,
    });
    setDialogAberto(true);
  };

  async function salvar() {
    if (!form.nome.trim()) return avisoAtencao("Informe o nome da conta.");
    if (!form.banco.trim()) return avisoAtencao("Informe o banco.");
    const { saldo, saldo_polpanca, ...cadastrais } = form;
    setSalvando(true);
    try {
      if (editando) {
        // O saldo só muda por pagamentos, recebimentos ou pelo Acerto (senha + motivo).
        await chamarApi(`/api/contas-bancarias/${editando.id}`, "PUT", cadastrais);
      } else {
        await chamarApi("/api/contas-bancarias", "POST", {
          ...cadastrais,
          saldo: Number(saldo) || 0,
          saldo_polpanca: Number(saldo_polpanca) || 0,
        });
      }
      await carregar();
      setDialogAberto(false);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar a conta bancária."));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(id: string | number) {
    if (excluindoId !== null) return;
    setExcluindoId(id);
    try {
      if (!(await deleteRegistro(`/api/contas-bancarias/${id}`))) return;
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir a conta bancária."));
    } finally {
      setExcluindoId(null);
    }
  }

  const abrirAcerto = (c: ContasBancarias) => {
    setAcerto(c);
    setAcertoSaldo(String(c.saldo ?? 0));
    setAcertoMotivo("");
    setAcertoSenha("");
  };

  async function confirmarAcerto() {
    if (!acerto) return;
    if (!Number.isFinite(Number(acertoSaldo)) || acertoSaldo === "") return avisoAtencao("Informe o novo saldo.");
    if (acertoMotivo.trim().length < 5) return avisoAtencao("Informe o motivo do acerto (mínimo 5 caracteres).");
    if (!acertoSenha) return avisoAtencao("Digite sua senha para confirmar.");
    setAcertando(true);
    try {
      await chamarApi(`/api/contas-bancarias/${acerto.id}/acerto`, "POST", {
        novo_saldo: Number(acertoSaldo),
        motivo: acertoMotivo,
        senha: acertoSenha,
      });
      setAcerto(null);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setAcertando(false);
    }
  }

  const campo = (id: string, rotulo: string, chave: "nome" | "banco" | "agencia" | "conta", placeholder: string) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{rotulo}</Label>
      <Input id={id} placeholder={placeholder} value={form[chave]} onChange={(e) => setForm({ ...form, [chave]: e.target.value })} className="bg-input border-border" />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-foreground dark:bg-background">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        <Sidebar collapsed={sidebarRecolhida} onCollapsedChange={setSidebarRecolhida} />
      </div>
      {menuAberto && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuAberto(false)} />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuAberto(false)} />
            <button type="button" onClick={() => setMenuAberto(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2 text-foreground shadow-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarRecolhida ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold text-foreground">Contas bancárias</h1>
        </header>

        <main className="mx-auto w-full space-y-6 p-4 sm:p-6">
          <Card className="bg-card border-border shadow-sm">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-2">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-foreground">
                <Landmark className="h-5 w-5 text-muted-foreground" />
                Cadastro de contas
              </CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="Buscar conta..." value={busca} onChange={(e) => setBusca(e.target.value)} className="h-8 w-44 bg-input border-border pl-8 text-xs" />
                </div>
                <PageSizeSelect pageSize={porPagina} onChange={setPorPagina} options={[5, 10, 25, 50]} />
                <Button onClick={abrirNova} size="sm" className="h-8 rounded-md bg-primary text-xs font-semibold text-white hover:bg-primary/90">
                  <Plus className="mr-1 h-3.5 w-3.5" /> Nova conta
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="fluxo" nome="conta bancária" nomePlural="contas bancárias" urlDe={(id) => `/api/contas-bancarias/${id}`} aoConcluir={() => carregar()} />
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <CabecalhoSelecao selecao={selecao} ids={visiveis.map((x) => x.id)} />
                      <SortableTableHead<ContasBancarias> label="Nome" sortKey="nome" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(c) => c.nome} />
                      <SortableTableHead<ContasBancarias> label="Banco" sortKey="banco" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(c) => c.banco} />
                      <SortableTableHead<ContasBancarias> label="Agência/Conta" sortKey="agencia_conta" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(c) => `${c.agencia} ${c.conta}`} />
                      <SortableTableHead<ContasBancarias> label="Tipo" sortKey="tipo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(c) => c.tipo} />
                      <SortableTableHead<ContasBancarias> label="Saldo" sortKey="saldo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(c) => Number(c.saldo) || 0} />
                      <SortableTableHead<ContasBancarias> label="Poup./Aplic." sortKey="saldo_polpanca" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(c) => Number(c.saldo_polpanca) || 0} />
                      <SortableTableHead<ContasBancarias> label="No fluxo" sortKey="fluxo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(c) => (c.fluxo !== false ? "Sim" : "Não")} />
                      <TableHead className="text-right text-xs font-bold uppercase text-muted-foreground">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visiveis.map((c) => (
                      <TableRow key={c.id} className="border-border">
                        <CelulaSelecao selecao={selecao} id={c.id} />
                        <TableCell className="font-bold uppercase text-foreground">{c.nome}</TableCell>
                        <TableCell className="text-xs uppercase text-muted-foreground">{c.banco}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">{c.agencia} / {c.conta}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{c.tipo}</TableCell>
                        <TableCell className={`text-sm font-bold ${Number(c.saldo) < 0 ? "text-red-600" : "text-emerald-600"}`}>{formatCurrency(Number(c.saldo) || 0)}</TableCell>
                        <TableCell className="text-xs font-medium text-blue-600">{formatCurrency(Number(c.saldo_polpanca) || 0)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{c.fluxo !== false ? "Sim" : "Não"}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="outline" size="sm" className="h-7 border-amber-200 bg-amber-50 text-[11px] text-amber-700 hover:bg-amber-100" onClick={() => abrirAcerto(c)}>
                              Acerto
                            </Button>
                            <Button variant="ghost" size="icon" aria-label="Editar conta" className="h-7 w-7 text-blue-600 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-100" onClick={() => abrirEdicao(c)}>
                              <Edit className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" aria-label="Excluir conta" className="h-7 w-7 text-red-400 hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-100" onClick={() => excluir(c.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {filtradas.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma conta bancária cadastrada.</p>}
              </div>
              <PaginationControls page={pagina} pageSize={porPagina} total={filtradas.length} onPageChange={setPagina} />
              <div className="mt-4 flex items-center justify-between rounded-lg border border-red-600 bg-red-100 p-3 text-xs dark:border-red-600 dark:bg-red-100">
                <span className="text-muted-foreground">Saldo total (contas + poupança/aplicação):</span>
                <span className={`text-base font-bold ${saldoTotal < 0 ? "text-red-600" : "text-emerald-600"}`}>{formatCurrency(saldoTotal)}</span>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
        <DialogContent className="max-w-md border-border bg-card">
          <DialogHeader>
            <DialogTitle className="text-foreground">{editando ? "Editar conta bancária" : "Nova conta bancária"}</DialogTitle>
            <DialogDescription>Informe os dados da conta corrente, poupança ou aplicação.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {campo("cb-nome", "Nome da conta / identificação", "nome", "Ex: BRADESCO PJ")}
            {campo("cb-banco", "Banco", "banco", "Ex: BRADESCO")}
            <div className="grid grid-cols-2 gap-4">
              {campo("cb-agencia", "Agência", "agencia", "1503")}
              {campo("cb-conta", "Conta", "conta", "26197-1")}
            </div>
            <div className="space-y-2">
              <Label>Tipo</Label>
              <Select value={form.tipo} onValueChange={(v) => setForm({ ...form, tipo: v ?? "Corrente" })}>
                <SelectTrigger className="bg-input border-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Corrente">Corrente</SelectItem>
                  <SelectItem value="Poupança">Poupança</SelectItem>
                  <SelectItem value="Investimento">Investimento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cb-saldo">Saldo inicial (R$)</Label>
                <InputMoeda permitirNegativo id="cb-saldo" value={form.saldo} disabled={!!editando} onValueChange={(v) => setForm({ ...form, saldo: v })} className="bg-input border-border" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cb-poup">Poupança / aplicação (R$)</Label>
                <InputMoeda permitirNegativo id="cb-poup" value={form.saldo_polpanca} disabled={!!editando} onValueChange={(v) => setForm({ ...form, saldo_polpanca: v })} className="bg-input border-border" />
              </div>
            </div>
            {editando && <p className="text-[11px] text-muted-foreground">Para corrigir o saldo use o botão Acerto.</p>}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.fluxo} onChange={(e) => setForm({ ...form, fluxo: e.target.checked })} />
              Entra no fluxo de caixa
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDialogAberto(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={salvando} className="bg-primary text-primary-foreground">
              {salvando ? "Salvando..." : editando ? "Salvar" : "Cadastrar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!acerto} onOpenChange={(aberto) => !aberto && setAcerto(null)}>
        <DialogContent className="max-w-md border-border bg-card">
          {acerto && (
            <>
              <DialogHeader>
                <DialogTitle className="text-foreground">Acerto de saldo — {acerto.nome}</DialogTitle>
                <DialogDescription>
                  Saldo atual {formatCurrency(Number(acerto.saldo) || 0)}. O acerto exige senha e motivo e fica registrado na auditoria.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Novo saldo (R$)</Label>
                  <Input type="number" step="0.01" value={acertoSaldo} onChange={(e) => setAcertoSaldo(e.target.value)} className="bg-input border-border" />
                  {Number.isFinite(Number(acertoSaldo)) && acertoSaldo !== "" && (
                    <p className="text-[11px] text-muted-foreground">Diferença: {formatCurrency(Number(acertoSaldo) - (Number(acerto.saldo) || 0))}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>Motivo do acerto</Label>
                  <Input value={acertoMotivo} onChange={(e) => setAcertoMotivo(e.target.value)} placeholder="Ex.: diferença de tarifa não lançada" className="bg-input border-border" />
                </div>
                <div className="space-y-2">
                  <Label>Sua senha</Label>
                  <Input type="password" autoComplete="current-password" value={acertoSenha} onChange={(e) => setAcertoSenha(e.target.value)} className="bg-input border-border" />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setAcerto(null)}>Cancelar</Button>
                  <Button onClick={confirmarAcerto} disabled={acertando}>{acertando ? "Confirmando..." : "Confirmar acerto"}</Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
