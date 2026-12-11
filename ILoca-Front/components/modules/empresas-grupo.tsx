"use client";

import { BotaoCamera } from "@/components/ui/botao-camera";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { Building2, Edit, Menu, Plus, Search, Trash2, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import type { EmpresaGrupo, EmpresaGrupoForm } from "@/lib/types";
import {
  avisoAtencao,
  avisoErro,
  avisoSucesso,
  chamarApi,
  deleteRegistro,
  formatarCNPJ,
  formatarCPF,
  formatarTelefone,
  lerImagemComprimida,
  mensagemErro,
} from "@/lib/utils";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";

const formularioInicial: EmpresaGrupoForm = {
  nome: "",
  razao_social: "",
  cpf: "",
  cnpj: "",
  inscricao_estadual: "",
  telefone: "",
  email: "",
  endereco: "",
  cidade: "",
  estado: "",
  cep: "",
  logo: "",
  cor_primaria: "",
  cor_secundaria: "",
  ativo: true,
};

const CAMPOS: [keyof EmpresaGrupoForm, string, ((valor: string) => string)?][] = [
  ["nome", "Nome fantasia"],
  ["razao_social", "Razão social"],
  ["cpf", "CPF", formatarCPF],
  ["cnpj", "CNPJ", formatarCNPJ],
  ["inscricao_estadual", "Inscrição estadual"],
  ["telefone", "Telefone", formatarTelefone],
  ["email", "E-mail"],
  ["endereco", "Endereço"],
  ["cidade", "Cidade"],
  ["estado", "UF", (valor) => valor.toUpperCase().slice(0, 2)],
  ["cep", "CEP"],
];

const CORES: [keyof EmpresaGrupoForm, string, string][] = [
  ["cor_primaria", "Cor primária (títulos e cabeçalhos do PDF)", "#c43d0b"],
  ["cor_secundaria", "Cor secundária (rodapé do PDF)", "#0f1b2d"],
];

const cidadeUf = (empresa: EmpresaGrupo) => [empresa.cidade, empresa.estado].filter(Boolean).join("/") || "-";

/** Empresas do grupo do cliente: a principal e as que servem para emitir propostas. */
export function EmpresasGrupo() {
  const [empresas, setEmpresas] = useState<EmpresaGrupo[]>([]);
  const [busca, setBusca] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<EmpresaGrupo | null>(null);
  const [form, setForm] = useState<EmpresaGrupoForm>(formularioInicial);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [excluindo, setExcluindo] = useState<string | number | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    try {
      const resposta = await chamarApi<{ data?: EmpresaGrupo[] }>("/api/empresas/grupo", "GET");
      setEmpresas(resposta.data ?? []);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível carregar as empresas."));
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  const principal = empresas.find((empresa) => empresa.tipo === "principal");
  const filtradas = useMemo(() => {
    const termo = busca.toLowerCase();
    return empresas
      .filter((empresa) => empresa.tipo !== "principal")
      .filter((empresa) =>
        [empresa.nome, empresa.razao_social, empresa.cpf, empresa.cnpj, empresa.cidade].some((valor) =>
          String(valor || "").toLowerCase().includes(termo),
        ),
      );
  }, [empresas, busca]);
  const { sortedItems, sortKey, sortDirection, toggleSort } = useSortableData(filtradas);
  const selecao = useSelecaoLote(sortedItems.map((x) => x.id));
  const editandoPrincipal = editando?.tipo === "principal";

  const alterar = (campo: keyof EmpresaGrupoForm, valor: string | boolean) => setForm((atual) => ({ ...atual, [campo]: valor }));

  async function carregarLogo(event: ChangeEvent<HTMLInputElement>) {
    const arquivo = event.target.files?.[0];
    if (!arquivo) return;
    try {
      alterar("logo", await lerImagemComprimida(arquivo, 800, 0.9));
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível carregar a imagem."));
    }
  }

  function novaEmpresa() {
    setEditando(null);
    setForm(formularioInicial);
    setDialogOpen(true);
  }

  function editar(empresa: EmpresaGrupo) {
    setEditando(empresa);
    const preenchido = { ...formularioInicial };
    for (const campo of Object.keys(formularioInicial) as (keyof EmpresaGrupoForm)[]) {
      const valor = empresa[campo];
      if (valor !== null && valor !== undefined) Object.assign(preenchido, { [campo]: valor });
    }
    setForm(preenchido);
    setDialogOpen(true);
  }

  async function salvar() {
    if (salvando) return;
    if (!form.nome.trim()) return avisoAtencao("Informe o nome da empresa.");
    setSalvando(true);
    try {
      await chamarApi(editando ? `/api/empresas/grupo/${editando.id}` : "/api/empresas/grupo", editando ? "PUT" : "POST", form);
      await carregar();
      setDialogOpen(false);
      avisoSucesso("Empresa salva.");
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar a empresa."));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(empresa: EmpresaGrupo) {
    if (!confirm(`Deseja realmente excluir a empresa ${empresa.nome}?`)) return;
    setExcluindo(empresa.id);
    try {
      if (await deleteRegistro(`/api/empresas/grupo/${empresa.id}`)) await carregar();
    } finally {
      setExcluindo(null);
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
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu" className="rounded-xl border border-border bg-card p-2 md:hidden">
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="text-lg font-bold sm:text-2xl">Empresas</h1>
          </div>
          <Button onClick={novaEmpresa}>
            <Plus className="mr-2 h-4 w-4" />
            Nova empresa
          </Button>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          {principal && (
            <Card className="border-emerald-300 bg-emerald-50/40">
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">Empresa principal</span>
                  <CardTitle className="mt-2 flex items-center gap-2 text-xl">
                    <Building2 className="h-5 w-5 text-emerald-700" />
                    {principal.nome}
                  </CardTitle>
                  {principal.razao_social && <p className="text-sm text-muted-foreground">{principal.razao_social}</p>}
                </div>
                <div className="flex items-center gap-3">
                  {principal.logo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={principal.logo} alt="Logo da empresa principal" className="h-14 max-w-40 rounded border border-border bg-white object-contain p-1" />
                  )}
                  <Button variant="outline" size="sm" onClick={() => editar(principal)}>
                    <Edit className="mr-1 h-4 w-4" />
                    Editar
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["CNPJ", principal.cnpj || "-"],
                    ["Telefone", principal.telefone || "-"],
                    ["Cidade/UF", cidadeUf(principal)],
                    ["Status", principal.ativo === false ? "Inativa" : "Ativa"],
                  ].map(([rotulo, valor]) => (
                    <div key={rotulo}>
                      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
                      <dd className="font-medium">{valor}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-4 text-sm">
              <p className="font-semibold text-emerald-800">Empresa principal (somente 1)</p>
              <p className="mt-1 text-muted-foreground">É a empresa dona dos dados do sistema: medições, frota, financeiro, estoque, relatórios e demais módulos pertencem a ela. Ela também pode emitir propostas.</p>
            </div>
            <div className="rounded-xl border border-blue-300 bg-blue-50/60 p-4 text-sm">
              <p className="font-semibold text-blue-800">Empresas para somente gerar propostas</p>
              <p className="mt-1 text-muted-foreground">Servem apenas para gerar propostas (nome, logo e cores no PDF). Não recebem lançamentos de frota, medições ou financeiro.</p>
            </div>
          </div>

          <Card>
            <CardContent className="pt-6">
              <div className="relative max-w-xl">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Buscar por nome, CPF, CNPJ ou cidade..." value={busca} onChange={(event) => setBusca(event.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Empresas para somente gerar propostas ({filtradas.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="empresas" nome="empresa" urlDe={(id) => `/api/empresas/grupo/${id}`} aoConcluir={() => carregar()} />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <CabecalhoSelecao selecao={selecao} ids={sortedItems.map((x) => x.id)} />
                      <SortableTableHead<EmpresaGrupo> label="Nome" sortKey="nome" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => e.nome} />
                      <SortableTableHead<EmpresaGrupo> label="CNPJ" sortKey="cnpj" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => e.cnpj} />
                      <SortableTableHead<EmpresaGrupo> label="CPF" sortKey="cpf" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => e.cpf} />
                      <SortableTableHead<EmpresaGrupo> label="Telefone" sortKey="telefone" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => e.telefone} />
                      <SortableTableHead<EmpresaGrupo> label="Cidade/UF" sortKey="cidade_uf" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => cidadeUf(e)} />
                      <SortableTableHead<EmpresaGrupo> label="Status" sortKey="status" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(e) => (e.ativo === false ? "Inativa" : "Ativa")} />
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedItems.map((empresa) => (
                      <TableRow key={String(empresa.id)}>
                        <CelulaSelecao selecao={selecao} id={empresa.id} />
                        <TableCell className="font-medium">{empresa.nome}</TableCell>
                        <TableCell>{empresa.cnpj || "-"}</TableCell>
                        <TableCell>{empresa.cpf || "-"}</TableCell>
                        <TableCell>{empresa.telefone || "-"}</TableCell>
                        <TableCell>{cidadeUf(empresa)}</TableCell>
                        <TableCell>{empresa.ativo === false ? "Inativa" : "Ativa"}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" onClick={() => editar(empresa)} aria-label="Editar empresa">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" disabled={excluindo === empresa.id} onClick={() => excluir(empresa)} aria-label="Excluir empresa">
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {filtradas.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma empresa encontrada.</p>}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar empresa" : "Nova empresa"}</DialogTitle>
            <DialogDescription>
              {editandoPrincipal
                ? "Dados cadastrais da empresa principal."
                : "Empresa usada apenas para gerar propostas: informe os dados que devem sair no PDF."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            {CAMPOS.map(([campo, rotulo, mascara]) => (
              <div key={campo} className="space-y-2">
                <Label htmlFor={`empresa-${campo}`}>{rotulo}</Label>
                <Input
                  id={`empresa-${campo}`}
                  value={String(form[campo] || "")}
                  onChange={(event) => alterar(campo, mascara ? mascara(event.target.value) : event.target.value)}
                />
              </div>
            ))}
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="empresa-logo">Logo da empresa</Label>
              <Input id="empresa-logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={carregarLogo} />
              <BotaoCamera onChange={carregarLogo} />
              {form.logo && (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.logo} alt="Pré-visualização da logo" className="h-16 max-w-48 rounded border border-border bg-white object-contain p-1" />
                  <Button type="button" variant="ghost" size="sm" onClick={() => alterar("logo", "")}>Remover</Button>
                </div>
              )}
            </div>
            {CORES.map(([campo, rotulo, padrao]) => (
              <div key={campo} className="space-y-2">
                <Label>{rotulo}</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={rotulo}
                    className="h-9 w-14 cursor-pointer rounded border border-border bg-transparent p-0.5"
                    value={/^#[0-9a-fA-F]{6}$/.test(String(form[campo] || "")) ? String(form[campo]) : padrao}
                    onChange={(event) => alterar(campo, event.target.value)}
                  />
                  <span className="text-xs text-muted-foreground">{form[campo] ? String(form[campo]) : "Padrão"}</span>
                  {form[campo] ? <Button type="button" variant="ghost" size="sm" onClick={() => alterar(campo, "")}>Limpar</Button> : null}
                </div>
              </div>
            ))}
            {!editandoPrincipal && (
              <div className="flex items-center gap-3 sm:col-span-2">
                <Switch checked={form.ativo} onCheckedChange={(valor) => alterar("ativo", valor)} />
                <Label>Empresa ativa</Label>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
