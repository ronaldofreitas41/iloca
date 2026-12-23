"use client";

import { useEffect, useState } from "react";
import { Copy, Edit, Layers, Menu, Plus, Trash2, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FuncoesPlano } from "@/components/ui/funcoes-plano";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { avisoAtencao, avisoErro, avisoSucesso, chamarApi, deleteRegistro, mensagemErro } from "@/lib/utils";
import type { PlanoCatalogo, PlanosCatalogo } from "@/lib/types";

type Formulario = { nome: string; usuarios: string; funcoes: string[] };
const vazio: Formulario = { nome: "", usuarios: "", funcoes: [] };

/** Tela do SUPER_ADMIN: planos padrão (só consulta) e planos personalizados, criados para casos específicos. */
export function Planos() {
  const [catalogo, setCatalogo] = useState<PlanosCatalogo>({ planos: [], funcoes: [] });
  const [carregando, setCarregando] = useState(true);
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<PlanoCatalogo | null>(null);
  const [form, setForm] = useState<Formulario>(vazio);
  const [salvando, setSalvando] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const [recolhida, setRecolhida] = useState(false);

  async function carregar() {
    try {
      setCatalogo(await chamarApi<PlanosCatalogo>("/api/empresas/planos", "GET"));
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  function abrir(plano: PlanoCatalogo | null, inicial: Formulario) {
    setEditando(plano);
    setForm(inicial);
    setAberto(true);
  }

  const dados = (p: PlanoCatalogo, nome: string): Formulario => ({ nome, usuarios: p.usuarios_inclusos ? String(p.usuarios_inclusos) : "", funcoes: p.funcoes });

  async function salvar() {
    if (salvando) return;
    if (!form.nome.trim()) return avisoAtencao("Informe o nome do plano.");
    const usuarios = form.usuarios === "" ? null : Number(form.usuarios);
    if (usuarios !== null && !(Number.isInteger(usuarios) && usuarios >= 1)) return avisoAtencao("A quantidade de usuários deve ser um número inteiro, ao menos 1.");
    if (form.funcoes.length === 0) return avisoAtencao("Libere ao menos uma função no plano.");
    setSalvando(true);
    try {
      await chamarApi(editando ? `/api/empresas/planos/${editando.id}` : "/api/empresas/planos", editando ? "PUT" : "POST", {
        nome: form.nome.trim(),
        usuarios_inclusos: usuarios,
        funcoes: form.funcoes,
      });
      setAberto(false);
      avisoSucesso(editando ? "Plano atualizado." : "Plano criado. Ele já pode ser escolhido na tela Empresas.");
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(plano: PlanoCatalogo) {
    if (plano.empresas > 0) return avisoAtencao(`Este plano está em uso por ${plano.empresas} empresa(s). Troque o plano delas antes de excluir.`);
    try {
      if (!(await deleteRegistro(`/api/empresas/planos/${plano.id}`))) return;
      avisoSucesso("Plano excluído.");
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  const tabela = (planos: PlanoCatalogo[]) => (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Usuários inclusos</TableHead>
            <TableHead>Funções liberadas</TableHead>
            <TableHead>Empresas no plano</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {planos.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-medium">{p.nome}</TableCell>
              <TableCell>{p.usuarios_inclusos ?? "A combinar"}</TableCell>
              <TableCell>{p.funcoes.length} de {catalogo.funcoes.length}</TableCell>
              <TableCell>{p.empresas}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" title="Duplicar como plano personalizado" aria-label={`Duplicar ${p.nome}`} onClick={() => abrir(null, dados(p, `${p.nome} (cópia)`.slice(0, 60)))}><Copy className="h-4 w-4" /></Button>
                  {p.personalizado && (
                    <>
                      <Button variant="ghost" size="icon" title="Editar" aria-label={`Editar ${p.nome}`} onClick={() => abrir(p, dados(p, p.nome))}><Edit className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" title="Excluir" aria-label={`Excluir ${p.nome}`} onClick={() => excluir(p)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );

  const personalizados = catalogo.planos.filter((p) => p.personalizado);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex"><Sidebar collapsed={recolhida} onCollapsedChange={setRecolhida} /></div>
      {menuAberto && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuAberto(false)} />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuAberto(false)} />
            <button type="button" onClick={() => setMenuAberto(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"><X className="h-5 w-5" /></button>
          </div>
        </div>
      )}
      <div className={`min-h-screen transition-[padding-left] duration-300 ${recolhida ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden"><Menu className="h-4 w-4" /></button>
            <h1 className="text-lg font-bold sm:text-2xl">Planos</h1>
          </div>
          <Button onClick={() => abrir(null, vazio)} disabled={carregando}><Plus className="mr-2 h-4 w-4" />Novo plano</Button>
        </header>
        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Layers className="h-5 w-5 text-primary" />Planos personalizados ({personalizados.length})</CardTitle>
              <p className="text-sm text-muted-foreground">Crie um plano do zero ou duplique um existente e ajuste. Depois, escolha-o ao editar a empresa.</p>
            </CardHeader>
            <CardContent>
              {personalizados.length > 0 ? tabela(personalizados) : <p className="py-6 text-center text-sm text-muted-foreground">{carregando ? "Carregando..." : "Nenhum plano personalizado ainda."}</p>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Planos padrão</CardTitle>
              <p className="text-sm text-muted-foreground">Seguem a tabela comercial e não podem ser alterados.</p>
            </CardHeader>
            <CardContent>{tabela(catalogo.planos.filter((p) => !p.personalizado))}</CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar plano" : "Novo plano"}</DialogTitle>
            <DialogDescription>
              {editando && editando.empresas > 0
                ? `A mudança vale para ${editando.empresas} empresa(s) neste plano, no próximo login de cada usuário. Empresas com funções ajustadas mantêm os ajustes, e o limite de usuários delas não muda.`
                : "Marque o que as empresas deste plano podem acessar."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="plano-nome">Nome do plano *</Label><Input id="plano-nome" maxLength={60} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="plano-usuarios">Usuários inclusos</Label><Input id="plano-usuarios" type="number" min={1} step={1} placeholder="A combinar" value={form.usuarios} onChange={(e) => setForm({ ...form, usuarios: e.target.value })} /></div>
          </div>
          <p className="text-sm font-medium">Funções liberadas: {form.funcoes.length} de {catalogo.funcoes.length}</p>
          <FuncoesPlano funcoes={catalogo.funcoes} marcadas={form.funcoes} onChange={(funcoes) => setForm((atual) => ({ ...atual, funcoes }))} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAberto(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
