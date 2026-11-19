"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Menu, Search, ShieldCheck, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { usuarioLogado } from "@/lib/permissoes-client";

type Registro = {
  id: string;
  usuario_nome?: string | null;
  acao?: string | null;
  modulo?: string | null;
  registro_id?: string | number | null;
  descricao?: string | null;
  ip?: string | null;
  criado_em: string;
};
type Resposta = {
  data: Registro[];
  total: number;
  pagina: number;
  limite: number;
  filtros: { usuarios: string[]; modulos: string[]; acoes: string[] };
};

const LIMITE = 50;
const selectClasse = "flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm";
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR");

/** Uma linha de texto por operação, no formato gravado/exportado. */
const linhaTexto = (r: Registro) =>
  `[${dataHora(r.criado_em)}] ${r.usuario_nome || "Sistema"} | ${r.acao || "-"} | ${r.modulo || "-"}${r.registro_id ? ` #${r.registro_id}` : ""} | ${(r.descricao || "").replace(/\s+/g, " ").trim()}${r.ip ? ` | IP ${r.ip}` : ""}`;

export function Auditoria() {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [pagina, setPagina] = useState(1);
  const [filtro, setFiltro] = useState({ usuario: "", modulo: "", acao: "", inicio: "", fim: "", busca: "" });
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [exportando, setExportando] = useState(false);

  useEffect(() => {
    setAdmin(String(usuarioLogado()?.perfil ?? "").toLowerCase() === "admin");
  }, []);

  const consulta = useCallback(
    (extra: Record<string, string>) => {
      const params = new URLSearchParams();
      for (const [chave, valor] of Object.entries({ ...filtro, ...extra })) if (valor) params.set(chave, valor);
      return params.toString();
    },
    [filtro],
  );

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await fetch(`/api/auditoria?${consulta({ pagina: String(pagina), limite: String(LIMITE) })}`, { credentials: "include" });
      setResposta(res.ok ? ((await res.json()) as Resposta) : null);
    } catch {
      setResposta(null);
    } finally {
      setCarregando(false);
    }
  }, [consulta, pagina]);

  useEffect(() => {
    if (admin) carregar();
  }, [admin, carregar]);

  const alterarFiltro = (campo: keyof typeof filtro, valor: string) => {
    setFiltro((atual) => ({ ...atual, [campo]: valor }));
    setPagina(1);
  };

  async function exportarTexto() {
    setExportando(true);
    try {
      const res = await fetch(`/api/auditoria?${consulta({ pagina: "1", limite: "5000" })}`, { credentials: "include" });
      if (!res.ok) throw new Error("Não foi possível exportar a auditoria.");
      const dados = (await res.json()) as Resposta;
      const texto = [...dados.data].reverse().map(linhaTexto).join("\n");
      const blob = new Blob([`﻿${texto}\n`], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `auditoria-${new Date().toISOString().slice(0, 10)}.txt`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (erro) {
      alert(erro instanceof Error ? erro.message : "Não foi possível exportar a auditoria.");
    } finally {
      setExportando(false);
    }
  }

  const totalPaginas = Math.max(1, Math.ceil((resposta?.total ?? 0) / LIMITE));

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
              <h1 className="text-xl font-bold tracking-tight">Auditoria</h1>
              <p className="text-xs text-muted-foreground">Registro de todas as operações concluídas pelos usuários</p>
            </div>
          </div>
          {admin && (
            <Button variant="outline" size="sm" onClick={exportarTexto} disabled={exportando}>
              <Download className="mr-1.5 h-4 w-4" />
              {exportando ? "Exportando..." : "Exportar .txt"}
            </Button>
          )}
        </header>

        <main className="mx-auto w-full max-w-375 space-y-5 p-4 sm:p-6 lg:p-8">
          {admin === false && (
            <Card>
              <CardContent className="flex items-center gap-3 p-6 text-sm">
                <ShieldCheck className="h-5 w-5 text-primary" />
                A auditoria é exclusiva para usuários administradores.
              </CardContent>
            </Card>
          )}

          {admin && (
            <>
              <Card>
                <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
                  <div className="space-y-1">
                    <Label>Usuário</Label>
                    <select className={selectClasse} value={filtro.usuario} onChange={(e) => alterarFiltro("usuario", e.target.value)}>
                      <option value="">Todos</option>
                      {resposta?.filtros.usuarios.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Módulo</Label>
                    <select className={selectClasse} value={filtro.modulo} onChange={(e) => alterarFiltro("modulo", e.target.value)}>
                      <option value="">Todos</option>
                      {resposta?.filtros.modulos.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Ação</Label>
                    <select className={selectClasse} value={filtro.acao} onChange={(e) => alterarFiltro("acao", e.target.value)}>
                      <option value="">Todas</option>
                      {resposta?.filtros.acoes.map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>De</Label>
                    <Input type="date" value={filtro.inicio} onChange={(e) => alterarFiltro("inicio", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Até</Label>
                    <Input type="date" value={filtro.fim} onChange={(e) => alterarFiltro("fim", e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Buscar</Label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input className="pl-8" value={filtro.busca} onChange={(e) => alterarFiltro("busca", e.target.value)} placeholder="Texto, IP..." />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">Operações registradas ({resposta?.total ?? 0})</CardTitle>
                  <span className="text-xs text-muted-foreground">Somente leitura — os registros não podem ser alterados nem apagados</span>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Data e hora</TableHead>
                          <TableHead>Usuário</TableHead>
                          <TableHead>Ação</TableHead>
                          <TableHead>Módulo</TableHead>
                          <TableHead>Descrição</TableHead>
                          <TableHead>IP</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {resposta?.data.map((r) => (
                          <TableRow key={r.id}>
                            <TableCell className="whitespace-nowrap text-xs">{dataHora(r.criado_em)}</TableCell>
                            <TableCell className="text-xs font-medium">{r.usuario_nome || "Sistema"}</TableCell>
                            <TableCell>
                              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold">{r.acao || "-"}</span>
                            </TableCell>
                            <TableCell className="text-xs">
                              {r.modulo || "-"}
                              {r.registro_id ? <span className="block text-[11px] text-muted-foreground">#{r.registro_id}</span> : null}
                            </TableCell>
                            <TableCell className="min-w-64 max-w-xl whitespace-normal break-words text-xs">{r.descricao || "-"}</TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground">{r.ip || "-"}</TableCell>
                          </TableRow>
                        ))}
                        {!carregando && (resposta?.data.length ?? 0) === 0 && (
                          <TableRow>
                            <TableCell colSpan={6} className="h-24 text-center text-sm text-muted-foreground">Nenhum registro encontrado.</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Página {pagina} de {totalPaginas}</span>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" disabled={pagina <= 1 || carregando} onClick={() => setPagina((p) => p - 1)}>Anterior</Button>
                      <Button variant="outline" size="sm" disabled={pagina >= totalPaginas || carregando} onClick={() => setPagina((p) => p + 1)}>Próxima</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
