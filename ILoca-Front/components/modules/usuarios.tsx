"use client";

import { useEffect, useMemo, useState } from "react";
import { Edit, Menu, Plus, Search, ShieldCheck, Trash2, UserCheck, Users, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PermissoesMatriz } from "@/components/ui/permissoes-matriz";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import { chamarApi, mensagemErro } from "@/lib/api-client";
import { deleteRegistro } from "@/lib/utils";
import { atualizarUsuarioDaSessao } from "@/lib/sessao";

/**
 * Usuários da empresa. Só o ADMIN acessa: cria usuários da PRÓPRIA empresa (a empresa vem do login, nunca do formulário)
 * e define o que cada um pode fazer. ADMIN não cria nem altera outro ADMIN.
 */
type UsuarioItem = {
  id: number;
  nome: string;
  login: string;
  perfil: string;
  permissoes: string[];
  ativo: boolean;
  senha_provisoria?: boolean;
  ultimo_acesso?: string | null;
};

type PerfilItem = { id: number; nome: string; permissoes: string[] };

type Form = { nome: string; login: string; senha: string; perfil: string; ativo: boolean; permissoes: string[] };

const formVazio: Form = { nome: "", login: "", senha: "", perfil: "OPERACIONAL", ativo: true, permissoes: [] };

const dataHora = (valor?: string | null) => (valor ? new Date(valor).toLocaleString("pt-BR") : "Nunca");

export function Usuarios() {
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [perfis, setPerfis] = useState<PerfilItem[]>([]);
  const [catalogo, setCatalogo] = useState<string[]>([]);
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<UsuarioItem | null>(null);
  const [form, setForm] = useState<Form>(formVazio);
  const [salvando, setSalvando] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [eu, setEu] = useState<string | null>(null);

  async function lista<T>(url: string): Promise<T[]> {
    const resposta = await fetch(url, { credentials: "include" });
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados?.error || "Não foi possível carregar os dados.");
    return Array.isArray(dados) ? dados : dados.data ?? [];
  }

  const [limiteUsuarios, setLimiteUsuarios] = useState<number | null>(null);

  async function carregar() {
    try {
      fetch("/api/empresas/atual", { credentials: "include" })
        .then((r) => (r.ok ? r.json() : null))
        .then((e) => setLimiteUsuarios(typeof e?.max_usuarios === "number" ? e.max_usuarios : null))
        .catch(() => null);
      const [u, p, c] = await Promise.all([lista<UsuarioItem>("/api/usuarios"), lista<PerfilItem>("/api/perfis"), lista<string>("/api/perfis/catalogo")]);
      setUsuarios(u);
      setPerfis(p);
      setCatalogo(c);
    } catch (erro) {
      alert(mensagemErro(erro));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    try {
      const salvo = sessionStorage.getItem("mh3_usuario");
      setEu(salvo ? String(JSON.parse(salvo).id) : null);
    } catch {
      /* sem sessionStorage */
    }
  }, []);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return termo ? usuarios.filter((u) => `${u.nome} ${u.login} ${u.perfil}`.toLowerCase().includes(termo)) : usuarios;
  }, [usuarios, busca]);

  const { sortedItems: ordenados, sortKey, sortDirection, toggleSort } = useSortableData(filtrados);

  const ehAdmin = (u: UsuarioItem) => u.perfil.toUpperCase() === "ADMIN";

  // Exclusão: chaves "modulo:excluir" dos módulos que o usuário já acessa.
  const chavesExcluir = catalogo.filter((c) => c.endsWith(":excluir") && form.permissoes.includes(c.slice(0, -":excluir".length)));
  const podeExcluirTudo = chavesExcluir.length > 0 && chavesExcluir.every((c) => form.permissoes.includes(c));
  function alternarExclusao(ligar: boolean) {
    setForm((atual) => {
      const alvo = catalogo.filter((c) => c.endsWith(":excluir") && atual.permissoes.includes(c.slice(0, -":excluir".length)));
      const resto = atual.permissoes.filter((p) => !alvo.includes(p));
      return { ...atual, permissoes: ligar ? [...resto, ...alvo] : resto };
    });
  }

  const limiteAtingido = limiteUsuarios !== null && usuarios.length >= limiteUsuarios;

  function novo() {
    if (limiteAtingido) {
      return alert(`Limite de usuários da empresa atingido (${usuarios.length} de ${limiteUsuarios}). Solicite ampliação do plano.`);
    }
    setEditando(null);
    setForm({ ...formVazio, permissoes: [...catalogo.filter((k) => !k.includes(":"))] });
    setDialogOpen(true);
  }

  function editar(usuario: UsuarioItem) {
    setEditando(usuario);
    setForm({ nome: usuario.nome, login: usuario.login, senha: "", perfil: usuario.perfil, ativo: usuario.ativo, permissoes: [...usuario.permissoes] });
    setDialogOpen(true);
  }

  /** Escolher um perfil existente (modelo) já carrega as permissões dele; dá para ajustar depois. */
  function escolherPerfil(nome: string) {
    const modelo = perfis.find((p) => p.nome.toLowerCase() === nome.trim().toLowerCase());
    setForm((atual) => ({ ...atual, perfil: nome, permissoes: modelo ? [...modelo.permissoes] : atual.permissoes }));
  }

  async function salvar() {
    if (salvando) return;
    if (!form.nome.trim() || !form.login.trim()) return alert("Informe o nome e o login.");
    if (!editando && form.senha.length < 8) return alert("A senha deve ter ao menos 8 caracteres, com letras e números.");
    if (editando && form.senha && form.senha.length < 8) return alert("A nova senha deve ter ao menos 8 caracteres, com letras e números.");
    setSalvando(true);
    try {
      const corpo: Record<string, unknown> = { nome: form.nome.trim(), login: form.login.trim(), perfil: form.perfil.trim() || "OPERACIONAL", ativo: form.ativo, permissoes: form.permissoes };
      if (form.senha) corpo.senha = form.senha;
      // o próprio ADMIN não altera o próprio perfil/permissões/status (o servidor recusa)
      if (editando && String(editando.id) === eu) {
        delete corpo.perfil;
        delete corpo.permissoes;
        delete corpo.ativo;
      }
      if (editando) await chamarApi(`/api/usuarios/${editando.id}`, "PUT", corpo);
      else await chamarApi("/api/usuarios", "POST", corpo);
      setDialogOpen(false);
      // alterou o próprio cadastro: o menu precisa refletir o novo nome/login sem sair do sistema
      if (editando && String(editando.id) === eu) await atualizarUsuarioDaSessao();
      await carregar();
    } catch (erro) {
      alert(mensagemErro(erro));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(usuario: UsuarioItem) {
    try {
      if (!(await deleteRegistro(`/api/usuarios/${usuario.id}`))) return;
      await carregar();
    } catch (erro) {
      alert(mensagemErro(erro));
    }
  }

  const proprio = editando !== null && String(editando.id) === eu;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex"><Sidebar collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} /></div>
      {menuOpen && <div className="fixed inset-0 z-50 flex md:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} /><div className="relative z-10 flex h-full"><Sidebar onClose={() => setMenuOpen(false)} /><button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"><X className="h-5 w-5" /></button></div></div>}
      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden"><Menu className="h-4 w-4" /></button>
            <h1 className="text-lg font-bold sm:text-2xl">Usuários</h1>
          </div>
          <div className="flex items-center gap-3">
            {limiteUsuarios !== null && (
              <span className={`text-xs font-semibold ${limiteAtingido ? "text-destructive" : "text-muted-foreground"}`}>
                {usuarios.length} de {limiteUsuarios} usuários
              </span>
            )}
            <Button onClick={novo} disabled={limiteAtingido}><Plus className="mr-2 h-4 w-4" />Novo usuário</Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><CardContent className="flex items-center gap-3 pt-6"><Users className="h-8 w-8 text-primary" /><div><p className="text-2xl font-bold">{usuarios.length}</p><p className="text-xs text-muted-foreground">usuários</p></div></CardContent></Card>
            <Card><CardContent className="flex items-center gap-3 pt-6"><UserCheck className="h-8 w-8 text-emerald-600" /><div><p className="text-2xl font-bold">{usuarios.filter((u) => u.ativo).length}</p><p className="text-xs text-muted-foreground">ativos</p></div></CardContent></Card>
            <Card><CardContent className="flex items-center gap-3 pt-6"><ShieldCheck className="h-8 w-8 text-blue-600" /><div><p className="text-2xl font-bold">{usuarios.filter(ehAdmin).length}</p><p className="text-xs text-muted-foreground">administradores</p></div></CardContent></Card>
          </div>
          <Card><CardContent className="pt-6"><div className="relative max-w-xl"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar por nome, login ou perfil..." value={busca} onChange={(e) => setBusca(e.target.value)} /></div></CardContent></Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-primary" />Usuários da empresa ({filtrados.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <SortableTableHead<UsuarioItem> label="Nome" sortKey="nome" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(u) => u.nome} />
                      <SortableTableHead<UsuarioItem> label="Login" sortKey="login" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(u) => u.login} />
                      <SortableTableHead<UsuarioItem> label="Perfil" sortKey="perfil" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(u) => u.perfil} />
                      <TableHead>Permissões</TableHead>
                      <SortableTableHead<UsuarioItem> label="Último acesso" sortKey="acesso" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(u) => u.ultimo_acesso} />
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordenados.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="font-medium">{u.nome}</TableCell>
                        <TableCell>{u.login}</TableCell>
                        <TableCell><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ehAdmin(u) ? "bg-blue-100 text-blue-800" : "bg-muted text-foreground"}`}>{u.perfil}</span></TableCell>
                        <TableCell className="text-xs text-muted-foreground">{ehAdmin(u) ? "Todas da empresa" : `${u.permissoes.length} chaves`}</TableCell>
                        <TableCell className="text-xs">{dataHora(u.ultimo_acesso)}</TableCell>
                        <TableCell>{u.ativo ? <span className="text-emerald-700">Ativo</span> : <span className="text-muted-foreground">Inativo</span>}{u.senha_provisoria ? <span className="ml-2 text-xs text-amber-700">(senha provisória)</span> : null}</TableCell>
                        <TableCell className="text-right">
                          {/* outro ADMIN não pode ser alterado nem excluído; o próprio só edita nome/login/senha */}
                          <Button variant="ghost" size="icon" aria-label="Editar usuário" disabled={ehAdmin(u) && String(u.id) !== eu} onClick={() => editar(u)}><Edit className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" aria-label="Excluir usuário" disabled={ehAdmin(u)} onClick={() => excluir(u)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {!carregando && filtrados.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum usuário encontrado.</p>}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>{editando ? "Editar usuário" : "Novo usuário"}</DialogTitle><DialogDescription>O usuário é criado na sua empresa. Defina o que ele pode acessar, criar/editar e excluir.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2"><Label>Nome</Label><Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="space-y-2"><Label>Login</Label><Input value={form.login} autoComplete="off" onChange={(e) => setForm({ ...form, login: e.target.value })} /></div>
            <div className="space-y-2"><Label>{editando ? "Nova senha (deixe em branco para manter)" : "Senha"}</Label><Input type="password" value={form.senha} autoComplete="new-password" onChange={(e) => setForm({ ...form, senha: e.target.value })} /></div>
            <div className="space-y-2">
              <Label>Perfil</Label>
              <Input list="perfis-modelo" value={form.perfil} disabled={proprio} onChange={(e) => escolherPerfil(e.target.value)} placeholder="Ex.: FINANCEIRO, OPERACIONAL" />
              <datalist id="perfis-modelo">{perfis.map((p) => <option key={p.id} value={p.nome} />)}<option value="OPERACIONAL" /><option value="FINANCEIRO" /><option value="COMERCIAL" /></datalist>
              <p className="text-xs text-muted-foreground">Nome livre. Perfis privilegiados (ADMIN) não podem ser atribuídos aqui.</p>
            </div>
            <div className="flex items-center gap-3 sm:col-span-2"><Switch checked={form.ativo} disabled={proprio} onCheckedChange={(v) => setForm({ ...form, ativo: v })} /><Label>Usuário ativo</Label></div>
          </div>
          {proprio ? (
            <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm text-muted-foreground">Você é administrador: tem acesso a todos os módulos da empresa e não pode alterar o próprio perfil, permissões ou status.</p>
          ) : (
            <>
              <div className="flex items-start gap-3 rounded-lg border border-border p-3">
                <Switch
                  checked={podeExcluirTudo}
                  onCheckedChange={alternarExclusao}
                />
                <div>
                  <Label>Autorizar a excluir (gerente)</Label>
                  <p className="text-xs text-muted-foreground">
                    Libera a exclusão em todos os módulos que este usuário já pode acessar. O sistema nunca exclui sozinho: só gestor ou usuário autorizado, e sempre com a senha de exclusão. Ajustes por módulo continuam na matriz abaixo.
                  </p>
                </div>
              </div>
              <PermissoesMatriz catalogo={catalogo} valor={form.permissoes} onChange={(permissoes) => setForm({ ...form, permissoes })} />
            </>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-4"><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button><Button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
