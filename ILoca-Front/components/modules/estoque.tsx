"use client";

import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  Eye,
  Menu,
  X,
  Package,
  DollarSign,
  MapPin,
  FileText,
  AlertTriangle,
  Edit,
  Trash2,
  ArrowLeftRight,
} from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Estoque, MovimentoEstoque } from "@/lib/types";
import {
  deleteRegistro,
  formatCurrency,
  chamarApi,
  mensagemErro,
  paginate,
  avisoAtencao,
  avisoErro,
} from "@/lib/utils";
import { PageSizeSelect, PaginationControls } from "@/components/ui/pagination";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";

export function ComponenteEstoque() {
  const [itens, setItens] = useState<Estoque[]>([]);
  const { autoria } = useAutoria("estoque", itens);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Estoque | null>(null);
  const [selectedItem, setSelectedItem] = useState<Estoque | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function fetchEstoque() {
    try {
      const res = await fetch("/api/estoque");
      const responseData = await res.json();
      const data = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.data)
        ? responseData.data
        : [];
      setItens(data);
    } catch (error) {
      console.error("Erro ao carregar estoque:", error);
    }
  }

  useEffect(() => {
    fetchEstoque();
  }, []);

  const itemVazio: Partial<Estoque> = {
    codigo: "",
    descricao: "",
    unidade: "UN",
    localizacao: "",
    estoque_minimo: "" as unknown as number,
    margem: "" as unknown as number,
    margem_perda: "" as unknown as number,
    finalidade: "venda",
  };
  const [formData, setFormData] = useState<Partial<Estoque>>(itemVazio);

  // Entrada de estoque feita aqui mesmo, sem sair da aba.
  const [movOpen, setMovOpen] = useState(false);
  const [movCodigo, setMovCodigo] = useState("");
  const [movQtd, setMovQtd] = useState("");
  const [movMotivo, setMovMotivo] = useState("");
  const [movObs, setMovObs] = useState("");
  const [movSalvando, setMovSalvando] = useState(false);
  const [movHistorico, setMovHistorico] = useState<MovimentoEstoque[]>([]);
  const [movCompras, setMovCompras] = useState<MovimentoEstoque[]>([]);
  const [movCusto, setMovCusto] = useState("");
  const [movFornecedor, setMovFornecedor] = useState("");
  const movItem = itens.find((i) => i.codigo === movCodigo);
  const movSaldoAtual = Number(movItem?.quantidade ?? 0);
  const movNumero = Number(movQtd.replace(",", "."));
  const movSaldoNovo = !movQtd || !Number.isFinite(movNumero) ? null : movSaldoAtual + movNumero;
  const maiorCusto = Math.max(0, ...movCompras.map((c) => Number(c.custo_unitario) || 0));

  async function carregarHistorico(codigo: string) {
    if (!codigo) {
      setMovCompras([]);
      return setMovHistorico([]);
    }
    // Últimas compras (entradas) do item: valor de custo e data, para comparar com a nova compra.
    fetch(`/api/estoque/movimentacoes?codigo=${encodeURIComponent(codigo)}&tipo=entrada&limite=3`)
      .then((r) => r.json())
      .then((d) => setMovCompras(Array.isArray(d?.data) ? d.data : []))
      .catch(() => setMovCompras([]));
    try {
      const res = await fetch(`/api/estoque/movimentacoes?codigo=${encodeURIComponent(codigo)}&limite=8`);
      const dados = await res.json();
      setMovHistorico(Array.isArray(dados?.data) ? dados.data : []);
    } catch {
      setMovHistorico([]);
    }
  }

  function abrirMovimentacao(item?: Estoque) {
    const codigo = item?.codigo ?? "";
    setMovCodigo(codigo);
    setMovQtd("");
    setMovMotivo("");
    setMovObs("");
    setMovCusto("");
    setMovFornecedor("");
    setMovOpen(true);
    carregarHistorico(codigo);
  }

  async function salvarMovimentacao() {
    if (movSalvando) return;
    if (!movItem) return avisoAtencao("Selecione o item do estoque.");
    if (!(movNumero > 0)) return avisoAtencao("A quantidade deve ser maior que zero.");
    if (!(Number(movCusto) > 0)) return avisoAtencao("Informe o custo unitário.");
    setMovSalvando(true);
    try {
      const res = await fetch("/api/estoque/movimentacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigo: movItem.codigo, quantidade: movNumero, custo_unitario: Number(movCusto), fornecedor: movFornecedor.trim(), motivo: movMotivo, observacoes: movObs }),
      });
      if (!res.ok) {
        const erro = await res.json().catch(() => null);
        throw new Error(erro?.error || "Não foi possível registrar a movimentação.");
      }
      await fetchEstoque();
      await carregarHistorico(movItem.codigo);
      setMovQtd("");
      setMovMotivo("");
      setMovObs("");
      setMovCusto("");
      setMovFornecedor("");
    } catch (erro) {
      avisoErro(erro instanceof Error ? erro.message : "Não foi possível registrar a movimentação.");
    } finally {
      setMovSalvando(false);
    }
  }

  // finalidade: um item pode ser de venda, de uso interno ou dos dois
  const paraVenda = (i: Partial<Estoque>) => i.finalidade !== "uso";
  const paraInterno = (i: Partial<Estoque>) => i.finalidade === "uso" || i.finalidade === "ambos";
  function alternarFinalidade(campo: "venda" | "uso") {
    const venda = campo === "venda" ? !paraVenda(formData) : paraVenda(formData);
    const uso = campo === "uso" ? !paraInterno(formData) : paraInterno(formData);
    if (!venda && !uso) return; // pelo menos uma fica marcada
    setFormData({ ...formData, finalidade: venda && uso ? "ambos" : venda ? "venda" : "uso" });
  }

  const comMargem = (custo: number, margem?: number | string | null) => (Number(custo) || 0) * (1 + (Number(margem) || 0) / 100);

  const UNIDADES_PADRAO = ["UN", "KG", "LT", "M", "M²", "M³", "CX", "PC", "PAR", "GL", "JG", "KIT", "FD", "SC"];
  const unidadesDisponiveis = [
    ...new Set([
      ...UNIDADES_PADRAO,
      ...itens.map((i) => String(i.unidade || "").trim().toUpperCase()).filter(Boolean),
      String(formData.unidade || "").trim().toUpperCase(),
    ].filter(Boolean)),
  ];

  const filteredItens = itens.filter((i) => {
    const term = search.toLowerCase();
    return (
      (i.codigo?.toLowerCase() || "").includes(term) ||
      (i.descricao?.toLowerCase() || "").includes(term) ||
      (i.localizacao?.toLowerCase() || "").includes(term)
    );
  });
  const {
    sortedItems: sortedItens,
    sortKey,
    sortDirection,
    toggleSort,
  } = useSortableData(filteredItens);

  // KPIs
  const totalItens = filteredItens.length;
  const estoqueBaixoCount = filteredItens.filter(
    (i) => i.quantidade <= i.estoque_minimo
  ).length;
  const valorTotalEstoque = filteredItens.reduce(
    (acc, i) => acc + (i.quantidade || 0) * (i.custo_unitario || 0),
    0
  );

  useEffect(() => {
    setPage(1);
  }, [search, pageSize]);

  const paginatedItens = paginate(sortedItens, page, pageSize);
  const selecao = useSelecaoLote(sortedItens.flatMap((x) => (x.id == null ? [] : [x.id])));

  const openViewItem = (item: Estoque) => {
    setSelectedItem(item);
    setViewDialogOpen(true);
  };

  const openNewItem = () => {
    setEditingItem(null);
    setFormData(itemVazio);
    setDialogOpen(true);
  };

  const openEditItem = (item: Estoque) => {
    setEditingItem(item);
    setFormData({ ...item });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.descricao?.trim()) return avisoAtencao("Informe a descrição.");
    const payload = {
      codigo: formData.codigo?.trim() || "",
      descricao: formData.descricao.trim(),
      unidade: formData.unidade || "UN",
      localizacao: formData.localizacao || "",
      estoque_minimo: Number(formData.estoque_minimo) || 0,
      // margens são texto no servidor
      // finalidade desmarcada não guarda margem
      margem: String(paraVenda(formData) ? Number(formData.margem) || 0 : 0),
      margem_perda: String(paraInterno(formData) ? Number(formData.margem_perda) || 0 : 0),
      finalidade: formData.finalidade || "venda",
    };

    const res = await fetch(editingItem ? `/api/estoque/${editingItem.id}` : "/api/estoque", {
      method: editingItem ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const erro = await res.json().catch(() => null);
      avisoErro(
        res.status === 401
          ? "Sua sessão expirou. Saia e entre novamente no sistema para salvar."
          : erro?.error || "Não foi possível salvar o item.",
      );
      return;
    }

    await fetchEstoque();
    setDialogOpen(false);
  };

  const handleDelete = async ({ id, codigo }: Estoque) => {
    if (deletingId) return;
    setDeletingId(codigo);
    try {
      if (!(await deleteRegistro(`/api/estoque/${id}`))) return;
      setItens((prev) => prev.filter((i) => i.codigo !== codigo));
      await fetchEstoque();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir o item do estoque."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-gray-800 dark:bg-background dark:text-foreground">
      {/* Sidebar Desktop */}
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        <Sidebar
          collapsed={sidebarCollapsed}
          onCollapsedChange={setSidebarCollapsed}
        />
      </div>

      {/* Sidebar Mobile */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="relative z-10 flex h-full">
            <Sidebar onClose={() => setMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2 text-foreground shadow-sm"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Area Principal */}
      <div
        className={`min-h-screen transition-[padding-left] duration-300 ${
          sidebarCollapsed ? "md:pl-18" : "md:pl-65"
        }`}
      >
        {/* Header */}
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-border dark:bg-background/95 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="rounded-xl border border-gray-200 bg-white p-2 md:hidden dark:border-border dark:bg-card"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-foreground">
                Estoque
              </h1>
              <p className="text-xs text-gray-500 dark:text-muted-foreground">
                Produtos, peças e materiais
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs border-gray-300"
              onClick={() => abrirMovimentacao()}
            >
              <ArrowLeftRight className="h-3.5 w-3.5 mr-1.5" />
              Movimentar
            </Button>
            <Button
              onClick={openNewItem}
              size="sm"
              className="bg-primary text-white hover:bg-primary/90 font-semibold"
            >
              <Plus className="h-4 w-4 mr-1" />
              Item
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-5 p-4 sm:p-6 lg:p-8">
          {/* Cards de Métricas (KPIs) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Card TOTAL ITENS */}
            <Card className="border-t-4 border-t-blue-500 border-x-0 border-b-0 shadow-sm bg-white dark:bg-card">
              <CardContent className="p-4">
                <span className="text-[11px] font-extrabold uppercase text-gray-500 dark:text-muted-foreground tracking-wider">
                  TOTAL ITENS
                </span>
                <div className="text-3xl font-extrabold text-blue-600 mt-1">
                  {totalItens}
                </div>
              </CardContent>
            </Card>

            {/* Card ESTOQUE BAIXO */}
            <Card className="border-t-4 border-t-amber-500 border-x-0 border-b-0 shadow-sm bg-white dark:bg-card">
              <CardContent className="p-4">
                <span className="text-[11px] font-extrabold uppercase text-gray-500 dark:text-muted-foreground tracking-wider">
                  ESTOQUE BAIXO
                </span>
                <div className="text-3xl font-extrabold text-amber-600 mt-1">
                  {estoqueBaixoCount}
                </div>
              </CardContent>
            </Card>

            {/* Card VALOR TOTAL */}
            <Card className="border-t-4 border-t-emerald-500 border-x-0 border-b-0 shadow-sm bg-white dark:bg-card">
              <CardContent className="p-4">
                <span className="text-[11px] font-extrabold uppercase text-gray-500 dark:text-muted-foreground tracking-wider">
                  VALOR TOTAL
                </span>
                <div className="text-3xl font-extrabold text-emerald-600 mt-1">
                  {formatCurrency(valorTotalEstoque)}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Barra de Busca e Tabela Principal */}
          <Card className="shadow-sm border-gray-200 bg-white dark:bg-card dark:border-border">
            <CardContent className="p-4 space-y-4">
              {/* Campo de Busca */}
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-500" />
                <Input
                  placeholder="BUSCAR POR CÓDIGO, DESCRIÇÃO, LOCALIZAÇÃO..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 text-xs uppercase placeholder:text-gray-400 bg-gray-50/50 border-gray-200 dark:bg-input dark:border-border"
                />
              </div>

              <PageSizeSelect pageSize={pageSize} onChange={setPageSize} />

              {/* Tabela estilo MH3 */}
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="estoque" nome="item" nomePlural="itens" urlDe={(id) => `/api/estoque/${id}`} aoConcluir={() => fetchEstoque()} />
                <Table>
                  <TableHeader>
                    <TableRow className="border-b border-gray-200 hover:bg-transparent dark:border-border">
                      <CabecalhoSelecao selecao={selecao} ids={paginatedItens.flatMap((x) => (x.id == null ? [] : [x.id]))} />
                      <SortableTableHead<Estoque> label="CÓD." sortKey="codigo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.codigo} />
                      <SortableTableHead<Estoque> label="DESCRIÇÃO" sortKey="descricao" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.descricao} />
                      <SortableTableHead<Estoque> label="LOCAL" sortKey="localizacao" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.localizacao} />
                      <SortableTableHead<Estoque> label="QTD" sortKey="quantidade" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.quantidade} />
                      <SortableTableHead<Estoque> label="MÍN" sortKey="estoque_minimo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.estoque_minimo} />
                      <SortableTableHead<Estoque> label="UN" sortKey="unidade" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.unidade} />
                      <SortableTableHead<Estoque> label="CUSTO" sortKey="custo_unitario" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.custo_unitario} />
                      <SortableTableHead<Estoque> label="VENDA" sortKey="preco_venda" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => comMargem(item.custo_unitario, item.margem)} />
                      <SortableTableHead<Estoque> label="PERDA" sortKey="valor_perda" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => comMargem(item.custo_unitario, item.margem_perda)} />
                      <SortableTableHead<Estoque> label="TOTAL" sortKey="valor_total" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.quantidade * item.custo_unitario} />
                      <SortableTableHead<Estoque> label="SIT." sortKey="situacao" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.quantidade <= item.estoque_minimo ? "Baixo" : "OK"} />
                      <TableHead>Criado por</TableHead>
                  <TableHead className="text-[11px] font-bold text-gray-500 uppercase tracking-wider py-2 text-right">
                        AÇÕES
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedItens.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={14} className="text-center py-6 text-gray-400 text-xs">
                          Nenhum produto cadastrado no estoque.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedItens.map((item) => {
                        const isBaixo = item.quantidade <= item.estoque_minimo;
                        const totalItem = item.quantidade * item.custo_unitario;

                        return (
                          <TableRow
                            key={item.codigo}
                            className="border-b border-gray-100 hover:bg-gray-50/80 dark:border-border dark:hover:bg-muted/50 text-xs"
                          >
                            {item.id == null ? <TableCell className="w-10" /> : <CelulaSelecao selecao={selecao} id={item.id} rotulo={item.descricao} />}
                            <TableCell className="font-mono text-gray-500 py-3">
                              {item.codigo}
                            </TableCell>
                            <TableCell className="w-64 min-w-48 max-w-64 whitespace-normal break-words font-bold text-gray-900 dark:text-foreground" title={item.descricao || undefined}>
                              <span className="line-clamp-3">{item.descricao}</span>
                            </TableCell>
                            <TableCell className="text-gray-500">
                              {item.localizacao || "-"}
                            </TableCell>
                            <TableCell className="font-bold text-amber-600">
                              {item.quantidade}
                            </TableCell>
                            <TableCell className="text-gray-500">
                              {item.estoque_minimo}
                            </TableCell>
                            <TableCell className="text-gray-500 uppercase">
                              {item.unidade}
                            </TableCell>
                            <TableCell className="text-gray-700 font-medium">
                              {formatCurrency(item.custo_unitario)}
                            </TableCell>
                            <TableCell className="text-purple-600 font-medium">
                              {paraVenda(item) ? formatCurrency(comMargem(item.custo_unitario, item.margem)) : "-"}
                            </TableCell>
                            <TableCell className="text-gray-700 font-medium">
                              {paraInterno(item) ? formatCurrency(comMargem(item.custo_unitario, item.margem_perda)) : "-"}
                            </TableCell>
                            <TableCell className="text-emerald-600 font-semibold">
                              {formatCurrency(totalItem)}
                            </TableCell>
                            <TableCell>
                              {isBaixo ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                  Baixo
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                  OK
                                </span>
                              )}
                            </TableCell>
                            <TableCell><AutoriaCelula autoria={autoria[String(item.id)]} /></TableCell>
                          <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-400"
                                  title="Visualizar detalhes"
                                  onClick={() => openViewItem(item)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-full bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-400"
                                  title="Dar entrada no estoque"
                                  onClick={() => abrirMovimentacao(item)}
                                >
                                  <ArrowLeftRight className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 rounded-full bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-950 dark:text-amber-400"
                                  title="Editar"
                                  onClick={() => openEditItem(item)}
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={deletingId !== null}
                                  className="h-7 w-7 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950 dark:text-rose-400"
                                  title="Excluir"
                                  onClick={() => handleDelete(item)}
                                >
                                  {deletingId === item.codigo && <span className="absolute bottom-0 left-1 h-0.5 w-5 animate-pulse bg-current" />}
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>

              <PaginationControls
                page={page}
                pageSize={pageSize}
                total={filteredItens.length}
                onPageChange={setPage}
              />
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Modal de Visualização Detalhada */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="bg-card border-border max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              Ficha do Produto — {selectedItem?.codigo}
            </DialogTitle>
            <DialogDescription>
              Detalhes completos de inventário, custos e precificação.
            </DialogDescription>
          </DialogHeader>

          {selectedItem && (
            <div className="space-y-5 py-2 text-xs">
              {/* Identificação Básica */}
              <div>
                <h3 className="font-bold text-sm text-foreground mb-3 flex items-center gap-1.5 border-b pb-1 border-border">
                  <FileText className="h-4 w-4 text-primary" /> Identificação
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-muted/30 p-3 rounded-lg border border-border">
                  <div>
                    <span className="text-muted-foreground block">Código:</span>
                    <strong className="text-foreground font-mono text-sm">{selectedItem.codigo}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground block">Descrição:</span>
                    <strong className="text-foreground text-sm">{selectedItem.descricao}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Unidade Medida:</span>
                    <strong className="text-foreground uppercase">{selectedItem.unidade}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Localização:</span>
                    <strong className="text-foreground">{selectedItem.localizacao || "-"}</strong>
                  </div>
                </div>
              </div>

              {/* Quantidade e Estoque */}
              <div>
                <h3 className="font-bold text-sm text-foreground mb-3 flex items-center gap-1.5 border-b pb-1 border-border">
                  <AlertTriangle className="h-4 w-4 text-primary" /> Controle de Quantidades
                </h3>
                <div className="grid grid-cols-3 gap-4 bg-muted/30 p-3 rounded-lg border border-border">
                  <div>
                    <span className="text-muted-foreground block">Qtd Atual:</span>
                    <strong className="text-amber-600 text-sm font-bold">{selectedItem.quantidade} {selectedItem.unidade}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Estoque Mínimo:</span>
                    <strong className="text-foreground">{selectedItem.estoque_minimo} {selectedItem.unidade}</strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Situação:</span>
                    <strong className={selectedItem.quantidade <= selectedItem.estoque_minimo ? "text-amber-600 font-bold" : "text-emerald-600 font-bold"}>
                      {selectedItem.quantidade <= selectedItem.estoque_minimo ? "Abaixo do Mínimo" : "Estoque Adequado"}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Valores e Margens */}
              <div>
                <h3 className="font-bold text-sm text-foreground mb-3 flex items-center gap-1.5 border-b pb-1 border-border">
                  <DollarSign className="h-4 w-4 text-primary" /> Precificação e Margem
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-muted/30 p-3 rounded-lg border border-border">
                  <div>
                    <span className="text-muted-foreground block">Custo Unitário:</span>
                    <strong className="text-foreground">{formatCurrency(selectedItem.custo_unitario)}</strong>
                  </div>
                  {([["Margem de venda", "Valor de venda", selectedItem.margem, paraVenda(selectedItem)], ["Margem de perda", "Valor com perda", selectedItem.margem_perda, paraInterno(selectedItem)]] as const).filter((l) => l[3]).map(([rotuloMargem, rotuloValor, margem]) => (
                    <div key={rotuloMargem}>
                      <span className="text-muted-foreground block">{rotuloValor} ({rotuloMargem.toLowerCase()} {Number(margem) || 0}%):</span>
                      <strong className="text-purple-600 font-bold">{formatCurrency(comMargem(selectedItem.custo_unitario, margem))}</strong>
                    </div>
                  ))}
                  <div>
                    <span className="text-muted-foreground block">Valor Total Em Estoque:</span>
                    <strong className="text-emerald-600 font-bold">
                      {formatCurrency(selectedItem.quantidade * selectedItem.custo_unitario)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Movimentação de Estoque */}
      <Dialog open={movOpen} onOpenChange={setMovOpen}>
        <DialogContent className="bg-card border-border max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-foreground text-lg">Entrada no estoque</DialogTitle>
            <DialogDescription>Informe a quantidade e o custo da compra. Fica tudo no histórico.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2 text-sm">
            <div className="space-y-2">
              <Label>Item</Label>
              <Select value={movCodigo} onValueChange={(v) => { setMovCodigo(v ?? ""); carregarHistorico(v ?? ""); }}>
                <SelectTrigger className="h-10 bg-input border-border">
                  <SelectValue placeholder="Selecione o item" />
                </SelectTrigger>
                <SelectContent>
                  {/* a lista não aceita opção sem valor: item antigo sem código aparece depois de receber um */}
                  {itens.filter((i) => i.codigo).map((i) => (
                    <SelectItem key={i.codigo} value={i.codigo}>
                      {i.codigo} — {i.descricao} (saldo {Number(i.quantidade ?? 0)} {i.unidade})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Custo unitário (R$)</Label>
                <InputMoeda value={movCusto} onValueChange={setMovCusto} className="h-10 bg-input border-border" />
              </div>
              <div className="space-y-2">
                <Label>Quantidade{movItem ? ` (${movItem.unidade})` : ""}</Label>
                <Input type="number" min="0" step="0.001" value={movQtd} onChange={(e) => setMovQtd(e.target.value)} className="h-10 bg-input border-border" />
              </div>
            </div>
            {movItem && (
              <div className="space-y-3 rounded-md border border-border bg-muted/20 p-3">
                <div className="space-y-2">
                  <Label>Fornecedor</Label>
                  <Input value={movFornecedor} onChange={(e) => setMovFornecedor(e.target.value)} className="h-10 bg-input border-border" />
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-primary">3 últimas compras deste item</p>
                  {movCompras.length === 0 ? (
                    <p className="text-xs text-muted-foreground">Nenhuma compra anterior registrada.</p>
                  ) : (
                    <ul className="divide-y divide-border rounded-md border border-border text-xs">
                      {movCompras.map((c) => (
                        <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                          <span>
                            <strong>{c.custo_unitario != null ? formatCurrency(Number(c.custo_unitario)) : "custo não informado"}</strong>
                            {" "}× {Number(c.quantidade)}{c.fornecedor ? ` — ${c.fornecedor}` : ""}
                          </span>
                          <span className="text-muted-foreground">{new Date(c.criado_em).toLocaleDateString("pt-BR")}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {maiorCusto > 0 && (
                    <p className="mt-2 text-xs">Custo usado nos cálculos (maior das 3): <strong>{formatCurrency(maiorCusto)}</strong></p>
                  )}
                </div>
              </div>
            )}
            {movItem && (
              <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
                Saldo atual: <strong>{movSaldoAtual}</strong>
                {movSaldoNovo !== null && (
                  <> → saldo após a entrada: <strong className="text-emerald-700">{movSaldoNovo}</strong></>
                )}
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Motivo</Label>
                <Input placeholder="Ex.: compra, devolução, inventário" value={movMotivo} onChange={(e) => setMovMotivo(e.target.value)} className="h-10 bg-input border-border" />
              </div>
              <div className="space-y-2">
                <Label>Observações</Label>
                <Input value={movObs} onChange={(e) => setMovObs(e.target.value)} className="h-10 bg-input border-border" />
              </div>
            </div>
            {movItem && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary">Últimas movimentações do item</p>
                {movHistorico.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhuma movimentação registrada.</p>
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border text-xs">
                    {movHistorico.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                        <span>
                          <strong className={m.tipo === "saida" ? "text-red-600" : m.tipo === "entrada" ? "text-emerald-700" : "text-amber-700"}>
                            {m.tipo === "saida" ? "Saída" : m.tipo === "entrada" ? "Entrada" : "Ajuste"} {Number(m.quantidade)}
                          </strong>{" "}
                          ({Number(m.saldo_anterior)} → {Number(m.saldo_novo)}){m.motivo ? ` — ${m.motivo}` : ""}
                        </span>
                        <span className="text-muted-foreground">{new Date(m.criado_em).toLocaleString("pt-BR")} · {m.usuario || "-"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setMovOpen(false)}>Fechar</Button>
            <Button onClick={salvarMovimentacao} disabled={movSalvando} className="bg-primary text-white hover:bg-primary/90">
              {movSalvando ? "Registrando..." : "Registrar entrada"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Cadastro/Edição */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card border-border max-w-3xl max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-foreground text-lg">
              {editingItem ? "Editar Item de Estoque" : "Novo Item de Estoque"}
            </DialogTitle>
            <DialogDescription>
              Preencha as informações do produto ou material.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-3 text-sm">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="codigo">Código</Label>
                <Input
                  id="codigo"
                  disabled={!!editingItem}
                  placeholder="Vazio = gerado automaticamente"
                  value={formData.codigo || ""}
                  onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                  className="h-10 bg-input border-border font-mono"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="descricao">Descrição</Label>
                <Input
                  id="descricao"
                  value={formData.descricao || ""}
                  onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                  className="h-10 bg-input border-border"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="unidade">Unidade de Medida</Label>
                <Select
                  value={formData.unidade || "UN"}
                  onValueChange={(valor) => setFormData({ ...formData, unidade: valor ?? "UN" })}
                >
                  <SelectTrigger id="unidade" className="h-10 bg-input border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {unidadesDisponiveis.map((unidade) => (
                      <SelectItem key={unidade} value={unidade}>{unidade}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="localizacao">Localização</Label>
                <Input
                  id="localizacao"
                  placeholder="Prateleira A1"
                  value={formData.localizacao || ""}
                  onChange={(e) => setFormData({ ...formData, localizacao: e.target.value })}
                  className="h-10 bg-input border-border"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Finalidade do item (marque uma ou as duas)</Label>
              <div className="flex flex-wrap gap-6">
                {([["venda", "Venda", paraVenda(formData)], ["uso", "Uso interno", paraInterno(formData)]] as const).map(([campo, rotulo, marcado]) => (
                  <label key={campo} className="flex items-center gap-2">
                    <input type="checkbox" checked={marcado} onChange={() => alternarFinalidade(campo)} className="h-4 w-4 accent-primary" />
                    {rotulo}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {([
                ["estoque_minimo", "Estoque Mínimo", true],
                ["margem", "Margem de venda (%)", paraVenda(formData)],
                ["margem_perda", "Margem de perda (%)", paraInterno(formData)],
              ] as const).filter((c) => c[2]).map(([campo, rotulo]) => (
                <div key={campo} className="space-y-2">
                  <Label htmlFor={campo}>{rotulo}</Label>
                  <Input
                    id={campo}
                    type="number"
                    step="0.01"
                    placeholder="0"
                    value={formData[campo] ?? ""}
                    onChange={(e) => setFormData({ ...formData, [campo]: e.target.value })}
                    className="h-10 bg-input border-border"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSave} className="bg-primary text-white hover:bg-primary/90">
              {editingItem ? "Salvar Alterações" : "Cadastrar Item"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}