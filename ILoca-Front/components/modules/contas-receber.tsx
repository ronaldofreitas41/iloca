"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Menu,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContaBancariaSelect } from "@/components/ui/conta-bancaria-select";
import { InputMoeda } from "@/components/ui/input-moeda";
import { NomeCadastroInput } from "@/components/ui/nome-cadastro-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ContaReceber, AcaoContaReceber, LancamentoManualForm } from "@/lib/types";
import {
  deleteRegistro,
  formatCurrency,
  formatDate,
  hojeISO,
  chamarApi,
  mensagemErro,
  paginate,
  avisoAtencao,
  avisoErro,
  avisoSucesso,
} from "@/lib/utils";
import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { PageSizeSelect, PaginationControls } from "@/components/ui/pagination";
import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";

const TITULOS: Record<AcaoContaReceber, { titulo: string; descricao: string; botao: string }> = {
  receber: {
    titulo: "Registrar recebimento",
    descricao: "Informe em qual conta o valor entrou. O saldo da conta será atualizado.",
    botao: "Confirmar recebimento",
  },
  remarcar: {
    titulo: "Remarcar vencimento",
    descricao: "O recebimento passa para a nova data e o fluxo de caixa é atualizado.",
    botao: "Remarcar",
  },
  atrasado: {
    titulo: "Marcar como atrasado",
    descricao: "A conta sai do fluxo de caixa e dos recebimentos e passa para Prejuízos.",
    botao: "Enviar para prejuízos",
  },
  retornar_medicao: {
    titulo: "Retornar medição para aguardando",
    descricao: "A conta sai do Contas a Receber e a medição volta a ser editável. Fica registrado na auditoria.",
    botao: "Retornar medição",
  },
  estornar: {
    titulo: "Estornar recebimento",
    descricao: "O valor sai do saldo da conta e a cobrança volta a ficar em aberto.",
    botao: "Estornar",
  },
};

const ROTULO_STATUS: Record<string, string> = {
  pendente: "Pendente",
  pago: "Recebido",
  remarcado: "Remarcado",
  atrasado: "Atrasado",
  renegociado: "Renegociado",
  cancelado: "Cancelado",
};

const COR_STATUS: Record<string, string> = {
  pendente: "bg-amber-100 text-amber-800",
  pago: "bg-emerald-100 text-emerald-800",
  remarcado: "bg-blue-100 text-blue-800",
  atrasado: "bg-red-100 text-red-800",
  renegociado: "bg-slate-200 text-slate-700",
  cancelado: "bg-slate-200 text-slate-700",
};

/** Receitas que não nascem de medição nem de venda do sistema. */
const TIPOS_MANUAIS = ["Negociação", "Venda de ativo", "Outros"];

const manualInicial = (): LancamentoManualForm => ({
  tipo: "",
  cliente: "",
  descricao: "",
  valor: "",
  vencimento: "",
  competencia: hojeISO().slice(0, 7),
});

export function ContasReceber() {
  const [contas, setContas] = useState<ContaReceber[]>([]);
  const { autoria } = useAutoria("contas_receber", contas);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("abertas");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [acao, setAcao] = useState<{ tipo: AcaoContaReceber; conta: ContaReceber } | null>(null);
  const [contaBanco, setContaBanco] = useState("");
  const [dataAcao, setDataAcao] = useState(hojeISO());
  const [motivo, setMotivo] = useState("");
  const [processando, setProcessando] = useState(false);
  const [senha, setSenha] = useState("");
  const [podeEstornar, setPodeEstornar] = useState(false);
  useEffect(() => setPodeEstornar(usuarioPode(usuarioLogado(), "contas_receber:estornar")), []);

  const [manual, setManual] = useState<LancamentoManualForm | null>(null);
  const [salvandoManual, setSalvandoManual] = useState(false);
  const alterarManual = (campo: keyof LancamentoManualForm, valor: string) =>
    setManual((atual) => (atual ? { ...atual, [campo]: valor } : atual));

  async function carregar() {
    const response = await fetch("/api/contas-receber", { credentials: "include" });
    const payload = await response.json();
    setContas(payload.data || []);
  }
  useEffect(() => {
    carregar();
  }, []);

  async function salvarManual() {
    if (!manual || salvandoManual) return;
    if (!manual.tipo) return avisoAtencao("Selecione o tipo do lançamento.");
    if (!manual.cliente.trim()) return avisoAtencao("Informe de quem é o recebimento.");
    if (!manual.descricao.trim()) return avisoAtencao("Descreva o lançamento.");
    if (!(Number(manual.valor) > 0)) return avisoAtencao("Informe o valor.");
    if (!manual.vencimento) return avisoAtencao("Informe o vencimento.");
    if (!manual.competencia) return avisoAtencao("Informe a competência.");
    setSalvandoManual(true);
    try {
      await chamarApi("/api/contas-receber", "POST", {
        cliente: manual.cliente.trim(),
        // o tipo abre a descrição: aparece na lista e é encontrado pela busca
        observacoes: `${manual.tipo}: ${manual.descricao.trim()}`,
        valor_total: Number(manual.valor),
        data_vencimento: manual.vencimento,
        competencia: manual.competencia,
        data_emissao: hojeISO(),
      });
      setManual(null);
      await carregar();
      avisoSucesso("Lançamento incluído em Contas a Receber.");
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o lançamento."));
    } finally {
      setSalvandoManual(false);
    }
  }

  async function excluir(id: string) {
    setDeletingId(id);
    try {
      if (!(await deleteRegistro(`/api/contas-receber/${id}`))) return;
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir a conta."));
    } finally {
      setDeletingId(null);
    }
  }

  function abrirAcao(tipo: AcaoContaReceber, conta: ContaReceber) {
    setAcao({ tipo, conta });
    // no estorno já vem a conta que recebeu
    setContaBanco(tipo === "estornar" ? String(conta.conta_banco_id ?? "") : "");
    setSenha("");
    setMotivo("");
    setDataAcao(tipo === "remarcar" ? conta.data_vencimento?.slice(0, 10) || hojeISO() : hojeISO());
  }

  async function confirmarAcao() {
    if (!acao) return;
    const { tipo, conta } = acao;
    if (tipo === "receber" && !contaBanco) return avisoAtencao("Selecione a conta que recebeu.");
    if (tipo !== "receber" && motivo.trim().length < 5) return avisoAtencao("Informe o motivo (mínimo 5 caracteres).");
    if (tipo === "estornar" && !senha) return avisoAtencao("Informe a sua senha.");
    setProcessando(true);
    try {
      await chamarApi(`/api/contas-receber/${conta.id}/acao`, "POST", {
        acao: tipo,
        conta_banco_id: contaBanco,
        data_recebimento: dataAcao,
        nova_data: dataAcao,
        motivo,
        senha,
      });
      setAcao(null);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setProcessando(false);
    }
  }

  const filtradas = contas.filter((conta) => {
    const status = conta.status || "pendente";
    const passaStatus =
      filtroStatus === "todas"
        ? true
        : filtroStatus === "abertas"
          ? status === "pendente" || status === "remarcado"
          : status === filtroStatus;
    const venc = conta.data_vencimento?.slice(0, 10) ?? "";
    const passaData =
      (!dateFrom || (venc !== "" && venc >= dateFrom)) &&
      (!dateTo || (venc !== "" && venc <= dateTo));
    return (
      passaStatus &&
      passaData &&
      `${conta.numero || ""} ${conta.cliente || ""} ${conta.observacoes || ""} ${conta.competencia || ""} ${status}`
        .toLowerCase()
        .includes(busca.toLowerCase())
    );
  });
  const {
    sortedItems: contasOrdenadas,
    sortKey,
    sortDirection,
    toggleSort,
  } = useSortableData(filtradas);
  useEffect(() => {
    setPage(1);
  }, [busca, filtroStatus, dateFrom, dateTo, pageSize]);

  const contasPaginadas = paginate(contasOrdenadas, page, pageSize);
  const selecao = useSelecaoLote(contasOrdenadas.map((x) => x.id));
  const totalFiltrado = filtradas.reduce((t, c) => t + (Number(c.valor_total) || 0), 0);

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
              className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              className="rounded-xl border border-border bg-card p-2 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold sm:text-2xl">Contas a receber</h1>
          </div>
          <div className="flex items-center gap-4">
            <p className="hidden max-w-sm text-right text-xs text-muted-foreground lg:block">
              Medições aprovadas e vendas faturadas geram contas automaticamente. Use o lançamento manual para o restante.
            </p>
            <Button onClick={() => setManual(manualInicial())}>
              <Plus className="mr-2 h-4 w-4" />
              Lançamento manual
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          {/* Filters */}
          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por lançamento, descrição, contratante/parceiro ou competência..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className="pl-9 bg-input border-border"
                  />
                </div>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="sm:w-44 bg-input border-border"
                />
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="sm:w-44 bg-input border-border"
                />
                <Select value={filtroStatus} onValueChange={setFiltroStatus}>
                  <SelectTrigger className="sm:w-44 bg-input border-border">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="abertas">Em aberto</SelectItem>
                    <SelectItem value="todas">Todas</SelectItem>
                    <SelectItem value="pendente">Pendentes</SelectItem>
                    <SelectItem value="remarcado">Remarcadas</SelectItem>
                    <SelectItem value="pago">Recebidas</SelectItem>
                    <SelectItem value="atrasado">Atrasadas</SelectItem>
                    <SelectItem value="renegociado">Renegociadas</SelectItem>
                    <SelectItem value="cancelado">Canceladas</SelectItem>
                  </SelectContent>
                </Select>
                <PageSizeSelect pageSize={pageSize} onChange={setPageSize} />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-primary" />
                Lista de contas ({filtradas.length}) — {formatCurrency(totalFiltrado)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="contas_receber" nome="conta a receber" nomePlural="contas a receber" urlDe={(id) => `/api/contas-receber/${id}`} aoConcluir={() => carregar()} />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <CabecalhoSelecao selecao={selecao} ids={contasPaginadas.map((x) => x.id)} />
                      <SortableTableHead<ContaReceber> label="Lançamento" sortKey="numero" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(conta) => conta.numero} />
                      <SortableTableHead<ContaReceber> label="Descrição" sortKey="observacoes" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(conta) => conta.observacoes} />
                      <SortableTableHead<ContaReceber> label="Contratante / Parceiro" sortKey="cliente" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(conta) => conta.cliente} />
                      <SortableTableHead<ContaReceber> label="Competência" sortKey="competencia" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(conta) => conta.competencia} />
                      <SortableTableHead<ContaReceber> label="Vencimento" sortKey="data_vencimento" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(conta) => conta.data_vencimento} />
                      <SortableTableHead<ContaReceber> label="Valor" sortKey="valor_total" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(conta) => Number(conta.valor_total) || 0} />
                      <SortableTableHead<ContaReceber> label="Status" sortKey="status" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(conta) => conta.status} />
                      <TableHead>Lançado por</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contasPaginadas.map((conta) => {
                      const status = conta.status || "pendente";
                      const aberta = status === "pendente" || status === "remarcado";
                      const atrasada = status === "atrasado";
                      const remarcada =
                        conta.vencimento_original &&
                        conta.data_vencimento &&
                        conta.vencimento_original.slice(0, 10) !== conta.data_vencimento.slice(0, 10);
                      return (
                        <TableRow key={conta.id}>
                          <CelulaSelecao selecao={selecao} id={conta.id} />
                          <TableCell className="font-mono text-xs">
                            {conta.numero || "-"}
                            <span className="block font-sans text-[11px] text-muted-foreground">
                              {conta.medicao_id ? "Origem: medição" : String(conta.venda_id ?? "").startsWith("AT-") ? "Origem: venda de ativo" : conta.venda_id ? "Origem: venda" : conta.prejuizo_id ? "Origem: renegociação" : "Lançamento manual"}
                            </span>
                          </TableCell>
                          <TableCell className="w-64 min-w-48 max-w-64 whitespace-normal break-words text-xs" title={conta.observacoes || undefined}>
                            <span className="line-clamp-3">{conta.observacoes || "-"}</span>
                          </TableCell>
                          <TableCell className="min-w-40 font-medium">{conta.cliente || "-"}</TableCell>
                          <TableCell>{conta.competencia || "-"}</TableCell>
                          <TableCell>
                            {formatDate(conta.data_vencimento)}
                            {remarcada && (
                              <span className="block text-[11px] text-muted-foreground">
                                original {formatDate(conta.vencimento_original)}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>{formatCurrency(Number(conta.valor_total || 0))}</TableCell>
                          <TableCell>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_STATUS[status] ?? "bg-slate-100"}`}>
                              {ROTULO_STATUS[status] ?? status}
                            </span>
                          </TableCell>
                          <TableCell>
                            <AutoriaCelula autoria={autoria[String(conta.id)]} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex flex-wrap justify-end gap-1">
                              {aberta && (
                                <>
                                  <Button variant="ghost" size="icon" title="Registrar recebimento" onClick={() => abrirAcao("receber", conta)}>
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                  </Button>
                                  <Button variant="ghost" size="icon" title="Remarcar vencimento" onClick={() => abrirAcao("remarcar", conta)}>
                                    <CalendarClock className="h-4 w-4 text-blue-600" />
                                  </Button>
                                  <Button variant="ghost" size="icon" title="Marcar como atrasado (prejuízo)" onClick={() => abrirAcao("atrasado", conta)}>
                                    <AlertTriangle className="h-4 w-4 text-red-600" />
                                  </Button>
                                  {conta.medicao_id && (
                                    <Button variant="ghost" size="icon" title="Retornar medição para aguardando" onClick={() => abrirAcao("retornar_medicao", conta)}>
                                      <Undo2 className="h-4 w-4 text-amber-600" />
                                    </Button>
                                  )}
                                </>
                              )}
                              {atrasada && (
                                <Button variant="ghost" size="icon" title="Registrar recebimento (sai de Prejuízos)" onClick={() => abrirAcao("receber", conta)}>
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                </Button>
                              )}
                              {status === "pago" && podeEstornar && (
                                <Button variant="ghost" size="icon" title="Estornar recebimento" onClick={() => abrirAcao("estornar", conta)}>
                                  <RotateCcw className="h-4 w-4 text-amber-600" />
                                </Button>
                              )}
                              {status === "pendente" && !conta.medicao_id && (!conta.venda_id || String(conta.venda_id).startsWith("AT-")) && !conta.prejuizo_id && (
                                <Button variant="ghost" size="icon" title="Excluir lançamento manual" disabled={deletingId === conta.id} onClick={() => excluir(conta.id)}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <PaginationControls
                page={page}
                pageSize={pageSize}
                total={filtradas.length}
                onPageChange={setPage}
              />
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog open={!!manual} onOpenChange={(aberto) => !aberto && setManual(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto bg-card sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Lançamento manual</DialogTitle>
            <DialogDescription>
              Para negociações, venda de ativos e outras receitas que o sistema não gera. A conta entra como pendente.
            </DialogDescription>
          </DialogHeader>
          {manual && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Tipo *</Label>
                <Select value={manual.tipo} onValueChange={(v) => alterarManual("tipo", v ?? "")}>
                  <SelectTrigger className="bg-input border-border">
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    {TIPOS_MANUAIS.map((tipo) => (
                      <SelectItem key={tipo} value={tipo}>{tipo}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-cliente">Cliente / pagador *</Label>
                <NomeCadastroInput id="manual-cliente" fontes={["clientes"]} value={manual.cliente} onChange={(v) => alterarManual("cliente", v)} className="bg-input border-border" aviso="Nome fora do cadastro: será lançado como digitado." />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="manual-descricao">Descrição *</Label>
                <Input id="manual-descricao" value={manual.descricao} onChange={(e) => alterarManual("descricao", e.target.value)} placeholder="Ex.: venda do caminhão ABC1D23" className="bg-input border-border" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-valor">Valor (R$) *</Label>
                <InputMoeda id="manual-valor" value={manual.valor} onValueChange={(v) => alterarManual("valor", String(v))} className="bg-input border-border" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-vencimento">Vencimento *</Label>
                <Input id="manual-vencimento" type="date" value={manual.vencimento} onChange={(e) => alterarManual("vencimento", e.target.value)} className="bg-input border-border" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="manual-competencia">Competência *</Label>
                <Input id="manual-competencia" type="month" value={manual.competencia} onChange={(e) => alterarManual("competencia", e.target.value)} className="bg-input border-border" />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button variant="outline" onClick={() => setManual(null)}>Cancelar</Button>
                <Button onClick={salvarManual} disabled={salvandoManual}>{salvandoManual ? "Salvando..." : "Lançar"}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!acao} onOpenChange={(aberto) => !aberto && setAcao(null)}>
        <DialogContent>
          {acao && (
            <>
              <DialogHeader>
                <DialogTitle>{TITULOS[acao.tipo].titulo}</DialogTitle>
                <DialogDescription>
                  {acao.conta.numero} — {acao.conta.cliente} — {formatCurrency(Number(acao.conta.valor_total || 0))}
                  <br />
                  {TITULOS[acao.tipo].descricao}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {acao.tipo === "receber" && (
                  <>
                    <div className="space-y-2">
                      <Label>Conta que recebeu</Label>
                      <ContaBancariaSelect value={contaBanco} onChange={setContaBanco} />
                    </div>
                    <div className="space-y-2">
                      <Label>Data do recebimento</Label>
                      <Input type="date" value={dataAcao} onChange={(e) => setDataAcao(e.target.value)} />
                    </div>
                  </>
                )}
                {acao.tipo === "estornar" && (
                  <div className="space-y-2">
                    <Label>Conta que terá o saldo acertado</Label>
                    <ContaBancariaSelect value={contaBanco} onChange={setContaBanco} />
                  </div>
                )}
                {acao.tipo === "remarcar" && (
                  <div className="space-y-2">
                    <Label>Nova data de vencimento</Label>
                    <Input type="date" value={dataAcao} onChange={(e) => setDataAcao(e.target.value)} />
                  </div>
                )}
                {acao.tipo !== "receber" && (
                  <div className="space-y-2">
                    <Label>Motivo (auditoria)</Label>
                    <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Descreva o motivo" />
                  </div>
                )}
                {acao.tipo === "estornar" && (
                  <div className="space-y-2">
                    <Label>Sua senha</Label>
                    <Input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setAcao(null)}>Cancelar</Button>
                  <Button onClick={confirmarAcao} disabled={processando}>
                    {processando ? "Processando..." : TITULOS[acao.tipo].botao}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
