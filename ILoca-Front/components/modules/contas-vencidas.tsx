"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Menu, Search, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ContaBancariaSelect } from "@/components/ui/conta-bancaria-select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { chamarApi, mensagemErro } from "@/lib/api-client";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

type Pagar = { id: string; numero?: string | null; descricao?: string | null; categoria?: string | null; fornecedor?: string | null; placa?: string | null; vencimento?: string | null; valor?: string | number | null; diasAtraso: number };
type Receber = { id: string; numero?: string | null; cliente?: string | null; descricao?: string | null; status?: string | null; vencimento?: string | null; valor?: string | number | null; diasAtraso: number };
type Dados = { pagar: Pagar[]; receber: Receber[]; acesso: { pagar: boolean; receber: boolean } };

const textoAtraso = (dias: number) => {
  if (dias === 0) return "Vence hoje";
  if (dias < 0) return `Vence em ${-dias} dia${dias === -1 ? "" : "s"}`;
  return `${dias} dia${dias === 1 ? "" : "s"} de atraso`;
};
const corPrazo = (dias: number) => (dias > 0 ? "text-red-600" : "text-amber-600");
const somar = (lista: { valor?: string | number | null }[]) => lista.reduce((t, i) => t + (Number(i.valor) || 0), 0);

export function ContasVencidas() {
  const [dados, setDados] = useState<Dados | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [pagando, setPagando] = useState<Pagar | null>(null);
  const [conta, setConta] = useState("");
  const [valorPago, setValorPago] = useState("");
  const [processando, setProcessando] = useState(false);

  function carregar() {
    return fetch("/api/contas-vencidas", { credentials: "include" })
      .then(async (res) => (res.ok ? ((await res.json()) as Dados) : null))
      .then(setDados)
      .catch(() => setDados(null))
      .finally(() => setCarregando(false));
  }

  useEffect(() => {
    carregar();
  }, []);

  async function confirmarPagamento() {
    if (!pagando) return;
    if (!conta) return alert("Selecione de qual conta sai o recurso.");
    setProcessando(true);
    try {
      await chamarApi(`/api/despesas/${pagando.id}/acao`, "POST", { acao: "pagar", conta_banco_id: conta, valor_pago: Number(valorPago) });
      setPagando(null);
      await carregar();
    } catch (e) {
      alert(mensagemErro(e));
    } finally {
      setProcessando(false);
    }
  }

  const termo = busca.trim().toLowerCase();
  const pagar = useMemo(
    () => (dados?.pagar ?? []).filter((d) => !termo || [d.numero, d.descricao, d.categoria, d.fornecedor, d.placa].some((v) => String(v ?? "").toLowerCase().includes(termo))),
    [dados, termo],
  );
  const receber = useMemo(
    () => (dados?.receber ?? []).filter((c) => !termo || [c.numero, c.cliente, c.descricao].some((v) => String(v ?? "").toLowerCase().includes(termo))),
    [dados, termo],
  );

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
            <button type="button" onClick={() => setMenuOpen(false)} className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2 text-foreground shadow-sm">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} className="rounded-xl border border-border bg-card p-2 md:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Contas Vencidas</h1>
              <p className="text-xs text-muted-foreground">Contas a pagar e a receber que vencem em até 10 dias, vencem hoje ou já venceram</p>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-5 p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="border-l-4 border-l-red-500">
              <CardContent className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">A pagar (vencidas e a vencer)</p>
                <p className="mt-1 text-2xl font-black text-red-600">{formatCurrency(somar(dados?.pagar ?? []))}</p>
                <p className="text-xs text-muted-foreground">{dados?.pagar.length ?? 0} conta(s)</p>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-amber-500">
              <CardContent className="p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">A receber (vencidas e a vencer)</p>
                <p className="mt-1 text-2xl font-black text-amber-600">{formatCurrency(somar(dados?.receber ?? []))}</p>
                <p className="text-xs text-muted-foreground">{dados?.receber.length ?? 0} conta(s)</p>
              </CardContent>
            </Card>
          </div>

          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por número, descrição, fornecedor ou cliente..." className="pl-9" />
          </div>

          {!carregando && !dados && (
            <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">Não foi possível carregar as contas vencidas.</p>
          )}

          {dados?.acesso.pagar && (
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TriangleAlert className="h-5 w-5 text-red-600" />
                  Contas a pagar vencidas e a vencer ({pagar.length})
                </CardTitle>
                <Link href="/contas-pagar" className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">Abrir contas a pagar</Link>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nº</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Categoria / Fornecedor</TableHead>
                        <TableHead>Vencimento</TableHead>
                        <TableHead>Prazo</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                        <TableHead className="text-right">Ação</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pagar.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="font-mono text-xs">{d.numero || "-"}</TableCell>
                          <TableCell className="w-72 min-w-48 max-w-72 whitespace-normal break-words text-xs" title={d.descricao || undefined}>
                            <span className="line-clamp-3">{d.descricao || "-"}</span>
                            {d.placa && <span className="block text-[11px] text-muted-foreground">Placa {d.placa}</span>}
                          </TableCell>
                          <TableCell className="text-xs">{[d.categoria, d.fornecedor].filter(Boolean).join(" · ") || "-"}</TableCell>
                          <TableCell>{formatDate(d.vencimento)}</TableCell>
                          <TableCell className={`text-xs font-medium ${corPrazo(d.diasAtraso)}`}>{textoAtraso(d.diasAtraso)}</TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(Number(d.valor || 0))}</TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" variant="outline" onClick={() => { setPagando(d); setConta(""); setValorPago(String(d.valor ?? "")); }}>
                              <Check className="mr-1 h-4 w-4" /> Pagar
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!carregando && pagar.length === 0 && (
                        <TableRow><TableCell colSpan={7} className="h-20 text-center text-sm text-muted-foreground">Nenhuma conta a pagar vencida ou a vencer em 10 dias.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

          {dados?.acesso.receber && (
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TriangleAlert className="h-5 w-5 text-amber-600" />
                  Contas a receber vencidas e a vencer ({receber.length})
                </CardTitle>
                <Link href="/contas-receber" className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">Abrir contas a receber</Link>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nº</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Vencimento</TableHead>
                        <TableHead>Prazo</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receber.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="font-mono text-xs">{c.numero || "-"}</TableCell>
                          <TableCell className="w-72 min-w-48 max-w-72 whitespace-normal break-words text-xs" title={c.descricao || undefined}>
                            <span className="line-clamp-3">{c.descricao || "-"}</span>
                          </TableCell>
                          <TableCell className="min-w-40 font-medium">{c.cliente || "-"}</TableCell>
                          <TableCell>{formatDate(c.vencimento)}</TableCell>
                          <TableCell className={`text-xs font-medium ${corPrazo(c.diasAtraso)}`}>{textoAtraso(c.diasAtraso)}</TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(Number(c.valor || 0))}</TableCell>
                        </TableRow>
                      ))}
                      {!carregando && receber.length === 0 && (
                        <TableRow><TableCell colSpan={6} className="h-20 text-center text-sm text-muted-foreground">Nenhuma conta a receber vencida ou a vencer em 10 dias.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>

      <Dialog open={!!pagando} onOpenChange={(aberto) => !aberto && setPagando(null)}>
        <DialogContent className="bg-card sm:max-w-md">
          {pagando && (
            <>
              <DialogHeader>
                <DialogTitle>Pagar {pagando.numero}</DialogTitle>
                <DialogDescription>{pagando.descricao}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>De qual conta sai o recurso?</Label>
                  <ContaBancariaSelect value={conta} onChange={setConta} />
                </div>
                <div className="space-y-2">
                  <Label>Valor pago (R$)</Label>
                  <InputMoeda value={valorPago} onValueChange={(v) => setValorPago(v)} />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setPagando(null)}>Cancelar</Button>
                  <Button onClick={confirmarPagamento} disabled={processando}>{processando ? "Processando..." : "Confirmar pagamento"}</Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
