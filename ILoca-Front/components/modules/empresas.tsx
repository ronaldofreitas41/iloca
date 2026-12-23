"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Edit, KeyRound, Menu, Plus, Search, Trash2, UserPlus, UserX, Users, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlanoEmpresa } from "@/components/ui/plano-empresa";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  deleteRegistro,
  formatarCNPJ,
  formatarTelefone,
  chamarApi,
  mensagemErro,
  avisoAtencao,
  avisoErro,
  avisoSucesso,
} from "@/lib/utils";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import type { EmpresaForm, AdminForm, EmpresaCadastro, PlanosCatalogo, UsuarioEmpresa } from "@/lib/types";

const ROTULO_VENCIMENTO: Record<string, string> = { pagamento: "Pagamento", teste_gratis: "Teste grátis" };

/** Situação do vencimento: vencido (vermelho), até 7 dias (âmbar) ou em dia. */
function situacaoVencimento(data?: string | null) {
  if (!data) return null;
  const alvo = new Date(`${data.slice(0, 10)}T00:00:00`);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dias = Math.round((alvo.getTime() - hoje.getTime()) / 86400000);
  if (dias < 0) return { dias, texto: `Vencido há ${-dias}d`, cor: "bg-red-100 text-red-700" };
  if (dias === 0) return { dias, texto: "Vence hoje", cor: "bg-red-100 text-red-700" };
  if (dias <= 7) return { dias, texto: `Vence em ${dias}d`, cor: "bg-amber-100 text-amber-800" };
  return { dias, texto: `Em dia (${dias}d)`, cor: "bg-emerald-100 text-emerald-800" };
}

const empresaVazia: EmpresaForm = { nome: "", razao_social: "", cnpj: "", telefone: "", email: "", cidade: "", estado: "", ativo: true, max_usuarios: "", data_vencimento: "", tipo_vencimento: "pagamento", plano: "", plano_funcoes: [] };
const adminVazio: AdminForm = { nome: "", login: "", senha: "" };

export function Empresas() {
  const [empresas, setEmpresas] = useState<EmpresaCadastro[]>([]);
  const [catalogo, setCatalogo] = useState<PlanosCatalogo>({ planos: [], funcoes: [] });
  const [busca, setBusca] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<EmpresaCadastro | null>(null);
  const [form, setForm] = useState<EmpresaForm>(empresaVazia);
  const [admin, setAdmin] = useState<AdminForm>(adminVazio);
  const [criarAdmin, setCriarAdmin] = useState(true);
  const [adminDe, setAdminDe] = useState<EmpresaCadastro | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  async function carregar() {
    try {
      const resposta = await fetch("/api/empresas", { credentials: "include" });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados?.error || "Não foi possível carregar as empresas.");
      setEmpresas(Array.isArray(dados) ? dados : dados.data ?? []);
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    chamarApi<PlanosCatalogo>("/api/empresas/planos", "GET").then(setCatalogo).catch((erro) => avisoErro(mensagemErro(erro)));
  }, []);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return empresas;
    return empresas.filter((e) => [e.nome, e.razao_social, e.cnpj, e.cidade, e.email].some((v) => String(v ?? "").toLowerCase().includes(termo)));
  }, [empresas, busca]);

  const { sortedItems: ordenadas, sortKey, sortDirection, toggleSort } = useSortableData(filtradas);

  function nova() {
    setEditando(null);
    setForm(empresaVazia);
    setAdmin(adminVazio);
    setCriarAdmin(true);
    setDialogOpen(true);
  }

  function editar(empresa: EmpresaCadastro) {
    setEditando(empresa);
    setForm({
      nome: empresa.nome ?? "",
      razao_social: empresa.razao_social ?? "",
      cnpj: formatarCNPJ(empresa.cnpj ?? ""),
      telefone: formatarTelefone(empresa.telefone ?? ""),
      email: empresa.email ?? "",
      cidade: empresa.cidade ?? "",
      estado: empresa.estado ?? "",
      ativo: empresa.ativo !== false,
      max_usuarios: empresa.max_usuarios == null ? "" : String(empresa.max_usuarios),
      data_vencimento: empresa.data_vencimento?.slice(0, 10) ?? "",
      tipo_vencimento: empresa.tipo_vencimento || "pagamento",
      plano: empresa.plano ?? "",
      plano_funcoes: empresa.plano ? empresa.plano_funcoes ?? [] : [],
    });
    setDialogOpen(true);
  }

  async function salvar() {
    if (salvando) return;
    if (!form.nome.trim()) return avisoAtencao("Informe o nome da empresa.");
    if (!editando && !form.plano) return avisoAtencao("Escolha o plano da empresa.");
    if (form.plano && form.plano_funcoes.length === 0) return avisoAtencao("Libere ao menos uma função do plano.");
    const maxUsuarios = Math.floor(Number(form.max_usuarios));
    if (!editando && !(maxUsuarios >= 1)) return avisoAtencao("Informe a quantidade de usuários da empresa (mínimo 1, já contando o administrador).");
    if (editando && form.max_usuarios !== "" && !(maxUsuarios >= 1)) return avisoAtencao("A quantidade de usuários deve ser ao menos 1.");
    const corpo = {
      ...form,
      max_usuarios: form.max_usuarios === "" ? undefined : maxUsuarios,
      data_vencimento: form.data_vencimento,
      tipo_vencimento: form.data_vencimento ? form.tipo_vencimento : "",
      plano_funcoes: form.plano ? form.plano_funcoes : undefined,
    };
    if (!editando && criarAdmin) {
      if (!admin.nome.trim() || !admin.login.trim()) return avisoErro("Informe o nome e o login do administrador.");
      if (admin.senha.length < 8) return avisoErro("A senha do administrador deve ter ao menos 8 caracteres, com letras e números.");
    }
    setSalvando(true);
    try {
      if (editando) {
        await chamarApi(`/api/empresas/${editando.id}`, "PUT", corpo);
      } else {
        const criada = await chamarApi<EmpresaCadastro>("/api/empresas", "POST", { ...corpo, cnpj: form.cnpj.trim() || null });
        if (criarAdmin) {
          try {
            await chamarApi(`/api/empresas/${criada.id}/admin`, "POST", admin);
          } catch (erro) {
            avisoErro(`Empresa criada, mas o administrador não foi criado: ${mensagemErro(erro)}`);
          }
        }
      }
      setDialogOpen(false);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setSalvando(false);
    }
  }

  async function criarPrimeiroAdmin() {
    if (!adminDe || salvando) return;
    if (!admin.nome.trim() || !admin.login.trim()) return avisoErro("Informe o nome e o login do administrador.");
    if (admin.senha.length < 8) return avisoErro("A senha deve ter ao menos 8 caracteres, com letras e números.");
    setSalvando(true);
    try {
      await chamarApi(`/api/empresas/${adminDe.id}/admin`, "POST", admin);
      avisoSucesso(`Administrador "${admin.login}" criado para ${adminDe.nome}.`);
      setAdminDe(null);
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivo(empresa: EmpresaCadastro) {
    try {
      await chamarApi(`/api/empresas/${empresa.id}`, "PUT", { ativo: empresa.ativo === false });
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  const [usuariosDe, setUsuariosDe] = useState<EmpresaCadastro | null>(null);
  const [usuariosLista, setUsuariosLista] = useState<UsuarioEmpresa[]>([]);
  const [carregandoUsuarios, setCarregandoUsuarios] = useState(false);

  async function verUsuarios(empresa: EmpresaCadastro) {
    setUsuariosDe(empresa);
    setUsuariosLista([]);
    setCarregandoUsuarios(true);
    try {
      const dados = await chamarApi<UsuarioEmpresa[] | { data?: UsuarioEmpresa[] }>(`/api/empresas/${empresa.id}/usuarios`, "GET");
      setUsuariosLista(Array.isArray(dados) ? dados : dados.data ?? []);
    } catch (erro) {
      avisoErro(mensagemErro(erro));
      setUsuariosDe(null);
    } finally {
      setCarregandoUsuarios(false);
    }
  }

  const dataHoraBr = (valor?: string | null) => {
    if (!valor) return "-";
    const d = new Date(valor);
    return Number.isNaN(d.getTime()) ? "-" : d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  };

  async function excluirUsuarios(empresa: EmpresaCadastro) {
    if (!confirm(`Deseja mesmo apagar TODOS os usuários da empresa ${empresa.nome}? Eles não poderão mais entrar no sistema.`)) return;
    try {
      if (!(await deleteRegistro(`/api/empresas/${empresa.id}/usuarios`))) return;
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  async function excluir(empresa: EmpresaCadastro) {
    if (!confirm(`Deseja mesmo apagar a empresa ${empresa.nome} e todos os seus dados?

Isso apaga usuários, cadastros, contratos, financeiro e todo o restante vinculado a ela. Não há como desfazer.`)) return;
    try {
      if (!(await deleteRegistro(`/api/empresas/${empresa.id}?cascata=true`))) return;
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  const alterar = <K extends keyof EmpresaForm>(campo: K, valor: EmpresaForm[K]) => setForm((atual) => ({ ...atual, [campo]: valor }));
  /** Trocar o plano sugere os usuários inclusos nele e o tipo de vencimento; ajustar funções não mexe nisso. */
  function alterarPlano(plano: string, plano_funcoes: string[]) {
    setForm((atual) => {
      const novo = { ...atual, plano, plano_funcoes };
      if (plano === atual.plano) return novo;
      const inclusos = catalogo.planos.find((p) => p.id === plano)?.usuarios_inclusos;
      if (inclusos && inclusos >= (editando?.total_usuarios ?? 0)) novo.max_usuarios = String(inclusos);
      if (plano) novo.tipo_vencimento = plano === "teste_gratis" ? "teste_gratis" : "pagamento";
      return novo;
    });
  }
  const alterarAdmin = (campo: keyof AdminForm, valor: string) => setAdmin((atual) => ({ ...atual, [campo]: valor }));

  const camposAdmin = (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="space-y-2"><Label>Nome do administrador</Label><Input value={admin.nome} onChange={(e) => alterarAdmin("nome", e.target.value)} /></div>
      <div className="space-y-2"><Label>Login</Label><Input value={admin.login} autoComplete="off" onChange={(e) => alterarAdmin("login", e.target.value)} /></div>
      <div className="space-y-2"><Label>Senha inicial</Label><Input type="password" value={admin.senha} autoComplete="new-password" onChange={(e) => alterarAdmin("senha", e.target.value)} /></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex"><Sidebar collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} /></div>
      {menuOpen && <div className="fixed inset-0 z-50 flex md:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} /><div className="relative z-10 flex h-full"><Sidebar onClose={() => setMenuOpen(false)} /><button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"><X className="h-5 w-5" /></button></div></div>}
      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden"><Menu className="h-4 w-4" /></button>
            <h1 className="text-lg font-bold sm:text-2xl">Empresas</h1>
          </div>
          <Button onClick={nova}><Plus className="mr-2 h-4 w-4" />Nova empresa</Button>
        </header>
        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <div className="rounded-xl border border-blue-300 bg-blue-50/60 p-4 text-sm dark:bg-blue-950/20">
            <p className="font-semibold text-blue-800 dark:text-blue-300">Como funciona</p>
            <p className="mt-1 text-muted-foreground">Cada empresa tem os próprios usuários e dados, totalmente isolados das demais. Cadastre a empresa e crie o administrador dela: ele cria os demais usuários e define as permissões. Empresa inativa não consegue entrar no sistema.</p>
          </div>
          <Card><CardContent className="pt-6"><div className="relative max-w-xl"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Buscar por nome, CNPJ, cidade ou e-mail..." value={busca} onChange={(e) => setBusca(e.target.value)} /></div></CardContent></Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" />Empresas cadastradas ({filtradas.length})</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <SortableTableHead<EmpresaCadastro> label="Nome" sortKey="nome" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => e.nome} />
                      <SortableTableHead<EmpresaCadastro> label="CNPJ" sortKey="cnpj" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => e.cnpj} />
                      <SortableTableHead<EmpresaCadastro> label="Cidade/UF" sortKey="cidade" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => `${e.cidade || ""} ${e.estado || ""}`} />
                      <SortableTableHead<EmpresaCadastro> label="E-mail" sortKey="email" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => e.email} />
                      <TableHead>Plano</TableHead>
                      <TableHead>Usuários</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead>Ativa</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordenadas.map((empresa) => (
                      <TableRow key={empresa.id}>
                        <TableCell className="font-medium">{empresa.nome}{empresa.razao_social ? <span className="block text-xs font-normal text-muted-foreground">{empresa.razao_social}</span> : null}</TableCell>
                        <TableCell>{empresa.cnpj ? formatarCNPJ(empresa.cnpj) : "-"}</TableCell>
                        <TableCell>{[empresa.cidade, empresa.estado].filter(Boolean).join("/") || "-"}</TableCell>
                        <TableCell>{empresa.email || "-"}</TableCell>
                        <TableCell>
                          {empresa.plano ? catalogo.planos.find((p) => p.id === empresa.plano)?.nome ?? empresa.plano : <span className="text-xs text-muted-foreground">Sem plano (acesso a tudo)</span>}
                          {empresa.plano_personalizado && <span className="block text-xs text-muted-foreground">ajustado</span>}
                        </TableCell>
                        <TableCell>{empresa.max_usuarios == null ? `${empresa.total_usuarios ?? 0} (sem limite)` : `${empresa.total_usuarios ?? 0} / ${empresa.max_usuarios}`}</TableCell>
                        <TableCell>
                          {(() => {
                            const sit = situacaoVencimento(empresa.data_vencimento);
                            if (!sit) return <span className="text-xs text-muted-foreground">-</span>;
                            return (
                              <div className="text-xs">
                                <div className="font-medium">
                                  {ROTULO_VENCIMENTO[empresa.tipo_vencimento ?? "pagamento"] ?? "Pagamento"}:{" "}
                                  {String(empresa.data_vencimento).slice(0, 10).split("-").reverse().join("/")}
                                </div>
                                <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 font-semibold ${sit.cor}`}>{sit.texto}</span>
                              </div>
                            );
                          })()}
                        </TableCell>
                        <TableCell><Switch checked={empresa.ativo !== false} onCheckedChange={() => alternarAtivo(empresa)} aria-label="Empresa ativa" /></TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" title="Criar administrador" aria-label="Criar administrador" onClick={() => { setAdmin(adminVazio); setAdminDe(empresa); }}><UserPlus className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" title="Ver usuários" aria-label="Ver usuários" onClick={() => verUsuarios(empresa)}><Users className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" title="Apagar todos os usuários" aria-label="Apagar todos os usuários" onClick={() => excluirUsuarios(empresa)}><UserX className="h-4 w-4 text-destructive" /></Button>
                          <Button variant="ghost" size="icon" aria-label="Editar empresa" onClick={() => editar(empresa)}><Edit className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" aria-label="Excluir empresa" onClick={() => excluir(empresa)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {!carregando && filtradas.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma empresa cadastrada.</p>}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{editando ? "Editar empresa" : "Nova empresa"}</DialogTitle><DialogDescription>Dados cadastrais da empresa cliente.</DialogDescription></DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            {([["nome", "Nome fantasia"], ["razao_social", "Razão social"], ["cnpj", "CNPJ"], ["telefone", "Telefone"], ["email", "E-mail"], ["cidade", "Cidade"], ["estado", "UF"]] as [keyof EmpresaForm, string][]).map(([campo, label]) => (
              <div key={campo} className="space-y-2"><Label>{label}</Label><Input value={String(form[campo] ?? "")} onChange={(e) => alterar(campo, (campo === "cnpj" ? formatarCNPJ(e.target.value) : campo === "telefone" ? formatarTelefone(e.target.value) : e.target.value) as never)} /></div>
            ))}
            <PlanoEmpresa catalogo={catalogo} plano={form.plano} funcoes={form.plano_funcoes} exigirPlano={!editando} onChange={alterarPlano} />
            <div className="space-y-2">
              <Label>Quantidade de usuários *</Label>
              <Input type="number" min={1} step={1} value={form.max_usuarios} onChange={(e) => alterar("max_usuarios", e.target.value as never)} placeholder="Ex.: 5" />
              <p className="text-xs text-muted-foreground">Limite de usuários da empresa. O administrador conta como o 1º usuário.</p>
            </div>
            <div className="space-y-2">
              <Label>Tipo de vencimento</Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={form.tipo_vencimento}
                onChange={(e) => alterar("tipo_vencimento", e.target.value as never)}
              >
                <option value="pagamento">Pagamento (mensalidade)</option>
                <option value="teste_gratis">Fim do teste grátis</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Data de vencimento</Label>
              <Input type="date" value={form.data_vencimento} onChange={(e) => alterar("data_vencimento", e.target.value as never)} />
              <p className="text-xs text-muted-foreground">Deixe em branco para empresa sem vencimento.</p>
            </div>
            <div className="flex items-center gap-3 sm:col-span-2"><Switch checked={form.ativo} onCheckedChange={(v) => alterar("ativo", v)} /><Label>Empresa ativa</Label></div>
          </div>
          {!editando && (
            <div className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex items-center gap-3"><Switch checked={criarAdmin} onCheckedChange={setCriarAdmin} /><Label className="flex items-center gap-2"><KeyRound className="h-4 w-4" />Criar o administrador da empresa agora</Label></div>
              {criarAdmin && camposAdmin}
            </div>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-4"><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button><Button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button></div>
        </DialogContent>
      </Dialog>

      <Dialog open={usuariosDe !== null} onOpenChange={(aberto) => !aberto && setUsuariosDe(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Usuários de {usuariosDe?.nome}</DialogTitle>
            <DialogDescription>{carregandoUsuarios ? "Carregando..." : `${usuariosLista.length} usuário(s)${usuariosDe?.max_usuarios != null ? ` de ${usuariosDe.max_usuarios} permitidos` : ""}.`}</DialogDescription>
          </DialogHeader>
          <Table>
            <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Login</TableHead><TableHead>Perfil</TableHead><TableHead>Situação</TableHead><TableHead>Último acesso</TableHead><TableHead>Criado em</TableHead></TableRow></TableHeader>
            <TableBody>
              {usuariosLista.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.nome}</TableCell>
                  <TableCell>{u.login}</TableCell>
                  <TableCell>{u.perfil ?? "-"}</TableCell>
                  <TableCell>{u.ativo === false ? "Inativo" : "Ativo"}</TableCell>
                  <TableCell>{dataHoraBr(u.ultimo_acesso)}</TableCell>
                  <TableCell>{dataHoraBr(u.criado_em)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!carregandoUsuarios && usuariosLista.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Esta empresa ainda não tem usuários.</p>}
        </DialogContent>
      </Dialog>

      <Dialog open={adminDe !== null} onOpenChange={(aberto) => !aberto && setAdminDe(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>Criar administrador</DialogTitle><DialogDescription>{adminDe?.nome} — o administrador cria os demais usuários e define as permissões. Só é possível criar o primeiro administrador de cada empresa.</DialogDescription></DialogHeader>
          {camposAdmin}
          <div className="flex justify-end gap-2 border-t border-border pt-4"><Button variant="outline" onClick={() => setAdminDe(null)}>Cancelar</Button><Button onClick={criarPrimeiroAdmin} disabled={salvando}>{salvando ? "Criando..." : "Criar administrador"}</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
