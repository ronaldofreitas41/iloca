"use client";

import { LeitorBoleto } from "@/components/ui/leitor-boleto";
import type { Boleto } from "@/lib/boleto";
import { NomeCadastroInput, useNomesCadastro, nomeNoCadastro } from "@/components/ui/nome-cadastro-input";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Receipt, Plus, Search, Edit, Trash2, Menu, X, CheckCircle2, RotateCcw, CheckCheck } from "lucide-react";
import { ContaBancariaSelect } from "@/components/ui/conta-bancaria-select";
import { Sidebar } from "@/components/layout/sidebar";
import { Despesa } from "@/lib/types";
import { RateioPlacas, emCentavos, type LinhaRateio } from "@/components/ui/rateio-placas";
import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import {
  deleteRegistro,
  getPlacas,
  getImplementosAvulsos,
  formatCurrency,
  dataCurta,
  chamarApi,
  mensagemErro,
  paginate,
  avisoAtencao,
  avisoErro,
  avisoSucesso,
} from "@/lib/utils";
import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
import { PageSizeSelect, PaginationControls } from "@/components/ui/pagination";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";

/** Placas da despesa: a única, ou todas as do rateio. */
const placasDe = (d: Despesa) => (d.rateio?.length ? d.rateio.map((r) => r.placa).join(", ") : d.placa || "");

// Funções auxiliares de formatação
export function ContasPagar() {
  const [despesas, setDespesas] = useState<Despesa[]>([]);
  const { autoria } = useAutoria("contas_pagar", despesas);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("pendente");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [placaFilter, setPlacaFilter] = useState("");
  const [placas, setPlacas] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingDespesa, setEditingDespesa] = useState<Despesa | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [parcelas, setParcelas] = useState<{ valor: string; data_vencimento: string }[]>([{ valor: "", data_vencimento: "" }]);
  const [qtdTexto, setQtdTexto] = useState("1");
  const [rateio, setRateio] = useState<LinhaRateio[] | null>(null); // null = uma placa só
  const [baixa, setBaixa] = useState<{ tipo: "pagar" | "estornar"; despesa: Despesa } | null>(null);
  const [baixaConta, setBaixaConta] = useState("");
  const [baixaValor, setBaixaValor] = useState("");
  const [baixaData, setBaixaData] = useState("");
  const [baixaMotivo, setBaixaMotivo] = useState("");
  const [processando, setProcessando] = useState(false);
  const [baixaSenha, setBaixaSenha] = useState("");
  const [podeEstornar, setPodeEstornar] = useState(false);
  useEffect(() => setPodeEstornar(usuarioPode(usuarioLogado(), "contas_pagar:estornar")), []);
  const [renegociacao, setRenegociacao] = useState<Despesa | null>(null);
  const [reneg, setReneg] = useState({ pago: "", conta: "", data: "", restante: "", vencimento: "" });

  async function fetchDespesas() {
    try {
      const res = await fetch("/api/despesas");
      const responseData = await res.json();
      setDespesas(Array.isArray(responseData) ? responseData : Array.isArray(responseData?.data) ? responseData.data : []);
    } catch (error) {
      console.error("Erro ao carregar despesas:", error);
    }
  }

  useEffect(() => {
    fetchDespesas();
    Promise.all([getPlacas(), getImplementosAvulsos()]).then(([frota, avulsos]) => setPlacas([...frota, ...avulsos.map((i) => i.numero)]));
  }, []);

  const [formData, setFormData] = useState({
    descricao: "",
    categoria: "Geral",
    fornecedor: "",
    data_competencia: "",
    data_vencimento: "",
    valor: "",
    observacoes: "",
    placa: "",
  });

  const filteredDespesas = despesas.filter((d) => {
    const matchesSearch =
      (d.descricao?.toLowerCase() || "").includes(search.toLowerCase()) ||
      (d.num_desp?.toLowerCase() || "").includes(search.toLowerCase()) ||
      (d.fornecedor?.toLowerCase() || "").includes(search.toLowerCase()) ||
      placasDe(d).toLowerCase().includes(search.toLowerCase());

    const matchesPlaca = !placaFilter || placasDe(d).toLowerCase().includes(placaFilter.trim().toLowerCase());

    const matchesCategory =
      categoryFilter === "all" || d.categoria === categoryFilter;

    const matchesStatus =
      statusFilter === "all" || d.status_disp === statusFilter;

    const vencimento = d.data_vencimento ? d.data_vencimento.slice(0, 10) : "";
    const matchesDate =
      (!dateFrom || vencimento >= dateFrom) && (!dateTo || vencimento <= dateTo);

    return matchesSearch && matchesPlaca && matchesCategory && matchesStatus && matchesDate;
  });
  const {
    sortedItems: sortedDespesas,
    sortKey,
    sortDirection,
    toggleSort,
  } = useSortableData(filteredDespesas);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, statusFilter, dateFrom, dateTo, placaFilter, pageSize]);

  const paginatedDespesas = paginate(sortedDespesas, page, pageSize);
  const selecao = useSelecaoLote(sortedDespesas.map((x) => x.id));

  // ---------- quitação de várias contas de uma vez (ex.: as parcelas de uma placa) ----------
  const [quitacaoAberta, setQuitacaoAberta] = useState(false);
  const [quitacao, setQuitacao] = useState({ conta: "", valor: "", data: "" });
  const pendentesDaLista = sortedDespesas.filter((d) => d.status_disp !== "pago");
  const selecionadasPendentes = pendentesDaLista.filter((d) => selecao.marcado(d.id));
  const selecionadasPagas = selecao.quantidade - selecionadasPendentes.length;
  const totalSelecionado = emCentavos(selecionadasPendentes.map((d) => Number(d.valor) || 0)) / 100;
  const diferencaQuitacao = totalSelecionado - (Number(quitacao.valor) || 0);

  const abrirQuitacao = () => {
    if (!selecionadasPendentes.length) return avisoAtencao("Selecione ao menos uma conta pendente.");
    setQuitacao({ conta: "", valor: totalSelecionado.toFixed(2), data: new Date().toISOString().slice(0, 10) });
    setQuitacaoAberta(true);
  };

  const confirmarQuitacao = async () => {
    const valor = Number(quitacao.valor) || 0;
    if (!quitacao.conta) return avisoAtencao("Selecione de qual conta sai o recurso.");
    if (!(valor > 0)) return avisoAtencao("Informe o valor pago.");
    if (valor > totalSelecionado) return avisoAtencao("O valor pago não pode ser maior que o valor total das contas selecionadas.");
    setProcessando(true);
    try {
      const resumo = await chamarApi<{ quantidade: number; diferenca: number }>("/api/despesas/quitar-lote", "POST", {
        ids: selecionadasPendentes.map((d) => d.id),
        conta_banco_id: quitacao.conta,
        valor_pago: valor,
        data_pagamento: quitacao.data,
      });
      setQuitacaoAberta(false);
      selecao.limpar();
      await fetchDespesas();
      avisoSucesso(
        `${resumo.quantidade} conta(s) quitada(s)` + (Number(resumo.diferenca) > 0 ? ` com desconto de ${formatCurrency(resumo.diferenca)}.` : "."),
      );
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível quitar as contas."));
    } finally {
      setProcessando(false);
    }
  };

  // com várias parcelas, o rateio é sobre a soma delas
  const totalDespesa = !editingDespesa && parcelas.length > 1
    ? emCentavos(parcelas.map((p) => Number(p.valor) || 0)) / 100
    : Number(formData.valor) || 0;

  const openNewDespesa = () => {
    setEditingDespesa(null);
    setFormData({
      descricao: "",
      categoria: "Geral",
      fornecedor: "",
      data_competencia: "",
      data_vencimento: "",
      valor: "",
      observacoes: "",
      placa: "",
    });
    setParcelas([{ valor: "", data_vencimento: "" }]);
    setQtdTexto("1");
    setRateio(null);
    setDialogOpen(true);
  };

  // Soma meses a uma data ISO (yyyy-mm-dd), limitando ao último dia do mês de destino.
  const somarMeses = (iso: string, meses: number) => {
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "";
    const total = Number(m[1]) * 12 + (Number(m[2]) - 1) + meses;
    const ano = Math.floor(total / 12);
    const mes = (total % 12) + 1;
    const dia = Math.min(Number(m[3]), new Date(ano, mes, 0).getDate());
    return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
  };

  const alterarQuantidadeParcelas = (texto: string) => {
    const digitos = texto.replace(/\D/g, "").slice(0, 3);
    setQtdTexto(digitos);
    const total = Number(digitos);
    if (!total) return; // campo vazio: permite apagar e digitar o valor completo
    if (total === 1 && parcelas[0]) {
      setFormData((f) => ({ ...f, valor: parcelas[0].valor || f.valor, data_vencimento: parcelas[0].data_vencimento || f.data_vencimento }));
    }
    setParcelas((atual) => {
      const primeira = {
        valor: atual[0]?.valor || formData.valor,
        data_vencimento: atual[0]?.data_vencimento || formData.data_vencimento,
      };
      return Array.from({ length: total }, (_, i) =>
        i === 0
          ? primeira
          : atual[i] ?? { valor: "", data_vencimento: primeira.data_vencimento ? somarMeses(primeira.data_vencimento, i) : "" },
      );
    });
  };

  const atualizarParcela = (indice: number, campo: "valor" | "data_vencimento", valor: string) =>
    setParcelas((atual) =>
      atual.map((p, i) => {
        if (i === indice) return { ...p, [campo]: valor };
        // Ao alterar a primeira data, as demais seguem mês a mês.
        if (indice === 0 && campo === "data_vencimento") return { ...p, data_vencimento: valor ? somarMeses(valor, i) : "" };
        return p;
      }),
    );

  const replicarPrimeiroValor = () =>
    setParcelas((atual) => atual.map((p) => ({ ...p, valor: atual[0]?.valor ?? "" })));

  /** Preenche o 1º pagamento com o que o boleto informa e guarda os números nas observações. */
  const aplicarBoleto = (boleto: Boleto) => {
    const valor = boleto.valor === null ? undefined : boleto.valor.toFixed(2);
    if (!editingDespesa && parcelas.length > 1) {
      if (valor) atualizarParcela(0, "valor", valor);
      if (boleto.vencimento) atualizarParcela(0, "data_vencimento", boleto.vencimento);
    }
    setFormData((f) => ({
      ...f,
      valor: valor ?? f.valor,
      data_vencimento: boleto.vencimento ?? f.data_vencimento,
      observacoes: f.observacoes.includes(boleto.codigo) ? f.observacoes : [f.observacoes, `Boleto: ${boleto.codigo}`].filter(Boolean).join(" | "),
    }));
  };

  const openEditDespesa = (despesa: Despesa) => {
    setEditingDespesa(despesa);
    setFormData({
      descricao: despesa.descricao || "",
      categoria: despesa.categoria || "Geral",
      fornecedor: despesa.fornecedor || "",
      data_competencia: despesa.data_competencia ? despesa.data_competencia.split("T")[0] : "",
      data_vencimento: despesa.data_vencimento ? despesa.data_vencimento.split("T")[0] : "",
      valor: despesa.valor || "",
      observacoes: despesa.observacoes || "",
      placa: despesa.placa || "",
    });
    setRateio(despesa.rateio?.length ? despesa.rateio.map((r) => ({ placa: r.placa, valor: Number(r.valor).toFixed(2) })) : null);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formData.descricao.trim()) return avisoAtencao("Informe a descrição.");
    const itens = (rateio ?? []).map((l) => ({ placa: l.placa.trim(), valor: Number(l.valor) || 0 }));
    if (rateio) {
      if (!itens.length || itens.some((l) => !l.placa || !(l.valor > 0))) return avisoAtencao("Informe placa e valor em todas as linhas do rateio.");
      if (emCentavos(itens.map((l) => l.valor)) !== emCentavos([totalDespesa])) return avisoAtencao(`A soma das placas precisa ser igual a ${formatCurrency(totalDespesa)}.`);
    }
    if ((rateio || formData.placa.trim()) && !editingDespesa && !confirm("Atenção: esta despesa com placa entra no histórico do veículo. Se o mesmo gasto já foi lançado em Manutenção, ele será DUPLICADO. Deseja continuar?")) return;
    try {
      if (editingDespesa) {
        await chamarApi(`/api/despesas/${editingDespesa.id}`, "PUT", {
          ...formData,
          rateio: itens,
          data_competencia: formData.data_competencia ? new Date(formData.data_competencia).toISOString() : null,
          data_vencimento: formData.data_vencimento ? new Date(formData.data_vencimento).toISOString() : null,
        });
      } else {
        const lista = parcelas.length > 1
          ? parcelas
          : [{ valor: formData.valor, data_vencimento: formData.data_vencimento }];
        if (lista.some((p) => !(Number(p.valor) > 0) || !p.data_vencimento)) {
          return avisoErro("Informe valor e vencimento de todos os pagamentos.");
        }
        await chamarApi("/api/despesas/lancamento", "POST", {
          ...formData,
          rateio: itens,
          parcelas: lista.map((p) => ({ valor: Number(p.valor), data_vencimento: p.data_vencimento })),
        });
      }
      await fetchDespesas();
      setDialogOpen(false);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar a despesa."));
    }
  };

  const abrirBaixa = (tipo: "pagar" | "estornar", despesa: Despesa) => {
    setBaixa({ tipo, despesa });
    // no estorno já vem a conta que pagou
    setBaixaConta(tipo === "estornar" ? String(despesa.conta_banco_id ?? "") : "");
    setBaixaSenha("");
    setBaixaValor(String(despesa.valor_pago ?? despesa.valor ?? ""));
    setBaixaData(new Date().toISOString().slice(0, 10));
    setBaixaMotivo("");
  };

  const confirmarBaixa = async () => {
    if (!baixa) return;
    if (baixa.tipo === "pagar" && !baixaConta) return avisoAtencao("Selecione de qual conta sai o recurso.");
    if (baixa.tipo === "pagar" && !(Number(baixaValor) > 0)) return avisoAtencao("Informe o valor pago.");
    if (baixa.tipo === "estornar" && baixaMotivo.trim().length < 5) return avisoAtencao("Informe o motivo (mínimo 5 caracteres).");
    if (baixa.tipo === "estornar" && !baixaSenha) return avisoAtencao("Informe a sua senha.");
    setProcessando(true);
    try {
      await chamarApi(`/api/despesas/${baixa.despesa.id}/acao`, "POST", {
        acao: baixa.tipo,
        conta_banco_id: baixaConta,
        valor_pago: Number(baixaValor),
        data_pagamento: baixaData,
        motivo: baixaMotivo,
        senha: baixaSenha,
      });
      setBaixa(null);
      await fetchDespesas();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    } finally {
      setProcessando(false);
    }
  };

  const abrirRenegociacao = (despesa: Despesa) => {
    setRenegociacao(despesa);
    setReneg({ pago: "", conta: "", data: new Date().toISOString().slice(0, 10), restante: Number(despesa.valor || 0).toFixed(2), vencimento: "" });
  };

  // o restante acompanha o valor pago; depois pode ser ajustado (juros ou desconto)
  const alterarPagoRenegociacao = (pago: string) =>
    setReneg((r) => ({ ...r, pago, restante: Math.max(0, Number(renegociacao?.valor || 0) - (Number(pago) || 0)).toFixed(2) }));

  const confirmarRenegociacao = async () => {
    if (!renegociacao) return;
    const pago = Number(reneg.pago) || 0;
    if (pago >= Number(renegociacao.valor)) return avisoAtencao("O pagamento parcial precisa ser menor que o valor da conta. Para quitar, use o botão de pagamento.");
    if (pago > 0 && !reneg.conta) return avisoAtencao("Selecione de qual conta sai o recurso.");
    if (!(Number(reneg.restante) > 0)) return avisoAtencao("Informe o valor do restante.");
    if (!reneg.vencimento) return avisoAtencao("Informe o vencimento do restante.");
    setProcessando(true);
    try {
      await chamarApi(`/api/despesas/${renegociacao.id}/acao`, "POST", {
        acao: "renegociar",
        valor_pago: pago,
        conta_banco_id: reneg.conta || null,
        data_pagamento: reneg.data,
        novo_saldo: Number(reneg.restante),
        nova_data: reneg.vencimento,
      });
      setRenegociacao(null);
      await fetchDespesas();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível renegociar a despesa."));
    } finally {
      setProcessando(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      if (!(await deleteRegistro(`/api/despesas/${id}`))) return;
      setDespesas((prev) => prev.filter((d) => d.id !== id));
      await fetchDespesas();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir a despesa."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:flex">
        <Sidebar
          collapsed={sidebarCollapsed}
          onCollapsedChange={setSidebarCollapsed}
        />
      </div>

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
              aria-label="Fechar menu"
              className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2 text-foreground shadow-sm"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div
        className={`min-h-screen transition-[padding-left] duration-300 ${
          sidebarCollapsed ? "md:pl-18" : "md:pl-65"
        }`}
      >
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

            <h1 className="truncate text-lg font-bold tracking-tight text-foreground sm:text-2xl">
              Contas a Pagar
            </h1>
          </div>

          <Button
            onClick={openNewDespesa}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2" />
            Nova Despesa
          </Button>
        </header>

        <main  className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">

      {/* Filters */}
      <Card className="bg-card border-border">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por descrição, número, fornecedor ou placa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-input border-border"
              />
            </div>
            <Input
              placeholder="Placa"
              list="placas-filtro"
              value={placaFilter}
              onChange={(e) => setPlacaFilter(e.target.value.toUpperCase())}
              className="sm:w-32 bg-input border-border"
            />
            <datalist id="placas-filtro">
              {placas.map((p) => <option key={p} value={p} />)}
            </datalist>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Período:</span>
              <Input
                type="date"
                aria-label="Vencimento de"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="sm:w-40 bg-input border-border"
              />
              <span>até</span>
              <Input
                type="date"
                aria-label="Vencimento até"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="sm:w-40 bg-input border-border"
              />
            </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="sm:w-44 bg-input border-border">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="pendente">Apenas pendentes</SelectItem>
                  <SelectItem value="pago">Apenas pagas</SelectItem>
                </SelectContent>
              </Select>
            <PageSizeSelect pageSize={pageSize} onChange={setPageSize} />
          </div>
        </CardContent>
      </Card>

      {/* Despesas Table */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-foreground flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" />
            Lista de Despesas ({filteredDespesas.length}) — {formatCurrency(filteredDespesas.reduce((t, d) => t + (Number(d.valor) || 0), 0))}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <BarraSelecaoLote
              selecao={selecao}
              modulo="contas_pagar"
              nome="conta a pagar"
              nomePlural="contas a pagar"
              urlDe={(id) => `/api/despesas/${id}`}
              aoConcluir={() => fetchDespesas()}
              acoes={
                <>
                  {selecionadasPendentes.length < pendentesDaLista.length && (
                    <Button type="button" variant="outline" size="sm" onClick={() => selecao.alternarVarios(pendentesDaLista.map((d) => d.id), true)}>
                      Selecionar todas as pendentes da lista ({pendentesDaLista.length})
                    </Button>
                  )}
                  <Button type="button" size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700" onClick={abrirQuitacao} disabled={!selecionadasPendentes.length}>
                    <CheckCheck className="mr-1 h-4 w-4" />
                    Quitar selecionadas ({selecionadasPendentes.length})
                  </Button>
                </>
              }
            />
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <CabecalhoSelecao selecao={selecao} ids={paginatedDespesas.map((x) => x.id)} />
                  <SortableTableHead<Despesa> label="Nº Desp." sortKey="num_desp" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.num_desp} />
                  <SortableTableHead<Despesa> label="Descrição" sortKey="descricao" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.descricao} />
                  <SortableTableHead<Despesa> label="Categoria" sortKey="categoria" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.categoria} />
                  <SortableTableHead<Despesa> label="Fornecedor" sortKey="fornecedor" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.fornecedor} />
                  <SortableTableHead<Despesa> label="Placa" sortKey="placa" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.placa} />
                  <SortableTableHead<Despesa> label="Vencimento" sortKey="data_vencimento" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.data_vencimento} />
                  <SortableTableHead<Despesa> label="Pagamento" sortKey="data_pagamento" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.data_pagamento} />
                  <SortableTableHead<Despesa> label="Valor" sortKey="valor" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => Number(despesa.valor) || 0} />
                  <SortableTableHead<Despesa> label="Status" sortKey="status_disp" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(despesa) => despesa.status_disp} />
                  <TableHead className="text-muted-foreground">Lançado por</TableHead>
                  <TableHead className="text-muted-foreground text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedDespesas.map((despesa) => (
                  <TableRow key={despesa.id} className="border-border">
                    <CelulaSelecao selecao={selecao} id={despesa.id} />
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {despesa.num_desp || "-"}
                    </TableCell>
                    <TableCell className="w-64 min-w-48 max-w-64 whitespace-normal break-words font-medium text-foreground" title={despesa.descricao || undefined}>
                      <span className="line-clamp-3">{despesa.descricao}</span>
                    </TableCell>
                    <TableCell>
                      <span className="px-2 py-1 rounded-full bg-secondary text-xs text-secondary-foreground">
                        {despesa.categoria}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {despesa.fornecedor || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {despesa.rateio?.length ? (
                        <span title={despesa.rateio.map((r) => `${r.placa}: ${formatCurrency(r.valor)}`).join("\n")}>
                          {despesa.rateio.map((r) => <span key={r.placa} className="block whitespace-nowrap">{r.placa}</span>)}
                        </span>
                      ) : despesa.placa || "-"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {dataCurta(despesa.data_vencimento, "-")}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {dataCurta(despesa.data_pagamento, "-")}
                    </TableCell>
                    <TableCell className="font-medium text-primary">
                      {formatCurrency(despesa.valor)}
                      {despesa.status_disp === "pago" && despesa.valor_pago != null && Number(despesa.valor_pago) !== Number(despesa.valor) && (
                        <span className="block text-[11px] text-muted-foreground">
                          pago {formatCurrency(despesa.valor_pago)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          despesa.status_disp === "pago"
                            ? "bg-green-100 text-green-600 dark:bg-green-100 dark:text-green-600"
                            : "bg-yellow-100 text-yellow-600 dark:bg-yellow-100 dark:text-yellow-600"
                        }`}
                      >
                        {despesa.status_disp}
                      </span>
                    </TableCell>
                    <TableCell>
                      <AutoriaCelula autoria={autoria[String(despesa.id)]} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {despesa.status_disp !== "pago" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Pagar (informar conta)"
                            className="h-8 w-8 text-emerald-600 hover:bg-emerald-100"
                            onClick={() => abrirBaixa("pagar", despesa)}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </Button>
                        ) : podeEstornar && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Estornar pagamento"
                            className="h-8 w-8 text-amber-600 hover:bg-amber-100"
                            onClick={() => abrirBaixa("estornar", despesa)}
                          >
                            <RotateCcw className="h-4 w-4" />
                          </Button>
                        )}
                        {despesa.status_disp !== "pago" && (
                          <Button variant="outline" size="sm" className="h-8 px-2 text-xs" onClick={() => abrirRenegociacao(despesa)}>
                            Renegociação
                          </Button>
                        )}
                        {despesa.status_disp !== "pago" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-blue-600 hover:bg-blue-100 hover:text-blue-700 dark:hover:bg-blue-100"
                            onClick={() => openEditDespesa(despesa)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        )}
                        {despesa.status_disp !== "pago" && !despesa.medicao_id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-100"
                            disabled={deletingId !== null}
                            onClick={() => handleDelete(despesa.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <PaginationControls
            page={page}
            pageSize={pageSize}
            total={filteredDespesas.length}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>
        </main>
      </div>

      {/* Modal / Dialog de Cadastro/Edição */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className={`bg-card border-border ${rateio ? "max-w-lg" : "max-w-md"}`}>
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingDespesa ? "Editar Despesa" : "Nova Despesa"}
            </DialogTitle>
            <DialogDescription>
              {editingDespesa
                ? "Edite as informações da despesa."
                : "Preencha os campos para cadastrar uma nova despesa."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4 max-h-[70vh] overflow-y-auto px-1">
            {!editingDespesa && (
              <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                O número da despesa é gerado automaticamente. Para pagar, use o botão de pagamento na lista
                (será pedida a conta de onde sai o recurso).
              </p>
            )}

            <LeitorBoleto key={editingDespesa?.id ?? "nova"} onLido={aplicarBoleto} />

            <div className="space-y-2">
              <Label htmlFor="descricao" className="text-foreground">Descrição</Label>
              <Input
                id="descricao"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                className="bg-input border-border"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="categoria" className="text-foreground">Categoria</Label>
                <Input
                  id="categoria"
                  value={formData.categoria}
                  onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                  className="bg-input border-border"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fornecedor" className="text-foreground">Fornecedor</Label>
                <NomeCadastroInput id="fornecedor" fontes={["fornecedores", "parceiros"]} value={formData.fornecedor} onChange={(v) => setFormData({ ...formData, fornecedor: v })} className="bg-input border-border" aviso="Fornecedor não encontrado no cadastro (fornecedores/parceiros). Confira o nome." />
              </div>
            </div>

            {!editingDespesa && (
              <div className="space-y-2">
                <Label className="text-foreground">Quantidade de pagamentos</Label>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={qtdTexto}
                  onChange={(e) => alterarQuantidadeParcelas(e.target.value)}
                  onBlur={() => setQtdTexto(String(parcelas.length))}
                  className="bg-input border-border"
                />
              </div>
            )}

            {!editingDespesa && parcelas.length > 1 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    Informe o 1º valor e a 1ª data: as demais datas seguem mês a mês e podem ser editadas.
                  </span>
                  <Button type="button" variant="outline" size="sm" onClick={replicarPrimeiroValor}>
                    Replicar 1º valor
                  </Button>
                </div>
                {parcelas.map((parcela, indice) => (
                  <div key={indice} className="grid grid-cols-[auto_1fr_1fr] items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">{indice + 1}/{parcelas.length}</span>
                    <InputMoeda
                      placeholder="Valor (R$)"
                      value={parcela.valor}
                      onValueChange={(v) => atualizarParcela(indice, "valor", v)}
                      className="bg-input border-border"
                    />
                    <Input
                      type="date"
                      value={parcela.data_vencimento}
                      onChange={(e) => atualizarParcela(indice, "data_vencimento", e.target.value)}
                      className="bg-input border-border"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="valor" className="text-foreground">Valor (R$)</Label>
                  <InputMoeda
                    id="valor"
                    value={formData.valor}
                    onValueChange={(v) => setFormData({ ...formData, valor: v })}
                    className="bg-input border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="data_vencimento" className="text-foreground">Vencimento</Label>
                  <Input
                    id="data_vencimento"
                    type="date"
                    value={formData.data_vencimento}
                    onChange={(e) => setFormData({ ...formData, data_vencimento: e.target.value })}
                    className="bg-input border-border"
                  />
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-sm text-foreground">
              <input type="checkbox" checked={!!rateio} onChange={(e) => setRateio(e.target.checked ? [] : null)} />
              Dividir o valor entre várias placas
            </label>

            {rateio ? (
              <RateioPlacas linhas={rateio} onChange={setRateio} placas={placas} total={totalDespesa} />
            ) : (
              <div className="space-y-2">
                <Label htmlFor="placa" className="text-foreground">Placa ou código do implemento (opcional)</Label>
                <Input
                  id="placa"
                  list="placas-form"
                  value={formData.placa}
                  onChange={(e) => setFormData({ ...formData, placa: e.target.value.toUpperCase() })}
                  className="bg-input border-border"
                />
                <datalist id="placas-form">
                  {placas.map((p) => <option key={p} value={p} />)}
                </datalist>
                {formData.placa.trim() && (
                  <p className="text-xs text-amber-600">
                    Com placa, a despesa entra no histórico do veículo. Se este gasto já foi lançado em Manutenção, vai duplicar.
                  </p>
                )}
              </div>
            )}

          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              className="bg-primary text-primary-foreground"
            >
              {editingDespesa ? "Salvar" : "Cadastrar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!renegociacao} onOpenChange={(aberto) => !aberto && setRenegociacao(null)}>
        <DialogContent className="bg-card border-border max-w-md">
          {renegociacao && (
            <>
              <DialogHeader>
                <DialogTitle className="text-foreground">Renegociação</DialogTitle>
                <DialogDescription>
                  {renegociacao.num_desp} — {renegociacao.descricao} — {formatCurrency(renegociacao.valor)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Pagamento parcial agora (R$)</Label>
                  <InputMoeda value={reneg.pago} onValueChange={alterarPagoRenegociacao} className="bg-input border-border" />
                  <p className="text-[11px] text-muted-foreground">Deixe em branco para só mudar o vencimento.</p>
                </div>
                {Number(reneg.pago) > 0 && (
                  <>
                    <div className="space-y-2">
                      <Label>De qual conta sai o recurso?</Label>
                      <ContaBancariaSelect value={reneg.conta} onChange={(conta) => setReneg((r) => ({ ...r, conta }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Data do pagamento</Label>
                      <Input type="date" value={reneg.data} onChange={(e) => setReneg({ ...reneg, data: e.target.value })} className="bg-input border-border" />
                    </div>
                  </>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Valor do restante (R$)</Label>
                    <InputMoeda value={reneg.restante} onValueChange={(restante) => setReneg((r) => ({ ...r, restante }))} className="bg-input border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label>Vencimento do restante</Label>
                    <Input type="date" value={reneg.vencimento} onChange={(e) => setReneg({ ...reneg, vencimento: e.target.value })} className="bg-input border-border" />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setRenegociacao(null)}>Cancelar</Button>
                  <Button onClick={confirmarRenegociacao} disabled={processando}>
                    {processando ? "Processando..." : "Confirmar renegociação"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={quitacaoAberta} onOpenChange={(aberto) => !aberto && setQuitacaoAberta(false)}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle className="text-foreground">Quitar contas selecionadas</DialogTitle>
            <DialogDescription>
              {selecionadasPendentes.length} conta(s) pendente(s)
              {selecionadasPagas > 0 ? ` — ${selecionadasPagas} já paga(s) na seleção será(ão) ignorada(s)` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Valor total das contas</p>
              <p className="text-2xl font-bold">{formatCurrency(totalSelecionado)}</p>
            </div>
            <div className="space-y-2">
              <Label>De qual conta sai o recurso?</Label>
              <ContaBancariaSelect value={quitacao.conta} onChange={(conta) => setQuitacao((q) => ({ ...q, conta }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Valor pago (R$)</Label>
                <InputMoeda value={quitacao.valor} onValueChange={(valor) => setQuitacao((q) => ({ ...q, valor }))} className="bg-input border-border" />
              </div>
              <div className="space-y-2">
                <Label>Data do pagamento</Label>
                <Input type="date" value={quitacao.data} onChange={(e) => setQuitacao((q) => ({ ...q, data: e.target.value }))} className="bg-input border-border" />
              </div>
            </div>
            {diferencaQuitacao > 0.004 && (
              <p className="text-sm text-emerald-700">Desconto na quitação: {formatCurrency(diferencaQuitacao)}</p>
            )}
            {diferencaQuitacao < -0.004 && (
              <p className="text-sm text-destructive">O valor pago não pode ser maior que o total ({formatCurrency(totalSelecionado)}).</p>
            )}
            <p className="text-[11px] text-muted-foreground">
              Todas as contas selecionadas ficam pagas. O valor pago é dividido entre elas na proporção do valor de cada uma;
              para desfazer, estorne conta a conta.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setQuitacaoAberta(false)}>Cancelar</Button>
              <Button onClick={confirmarQuitacao} disabled={processando}>
                {processando ? "Processando..." : `Quitar ${selecionadasPendentes.length} conta(s)`}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!baixa} onOpenChange={(aberto) => !aberto && setBaixa(null)}>
        <DialogContent className="bg-card border-border max-w-md">
          {baixa && (
            <>
              <DialogHeader>
                <DialogTitle className="text-foreground">
                  {baixa.tipo === "pagar" ? "Pagar despesa" : "Estornar pagamento"}
                </DialogTitle>
                <DialogDescription>
                  {baixa.despesa.num_desp} — {baixa.despesa.descricao} — {formatCurrency(baixa.despesa.valor)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {baixa.tipo === "pagar" ? (
                  <>
                    <div className="space-y-2">
                      <Label>De qual conta sai o recurso?</Label>
                      <ContaBancariaSelect value={baixaConta} onChange={setBaixaConta} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label>Valor pago (R$)</Label>
                        <InputMoeda value={baixaValor} onValueChange={(v) => setBaixaValor(v)} className="bg-input border-border" />
                        <p className="text-[11px] text-muted-foreground">Quita a conta, mesmo que difira do previsto (juros, multa, desconto). Para pagar só uma parte, use Renegociação.</p>
                      </div>
                      <div className="space-y-2">
                        <Label>Data do pagamento</Label>
                        <Input type="date" value={baixaData} onChange={(e) => setBaixaData(e.target.value)} className="bg-input border-border" />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-2">
                      <Label>Conta que terá o saldo acertado</Label>
                      <ContaBancariaSelect value={baixaConta} onChange={setBaixaConta} />
                      <p className="text-[11px] text-muted-foreground">
                        {formatCurrency(baixa.despesa.valor_pago ?? baixa.despesa.valor)} volta para o saldo desta conta e a despesa fica em aberto.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label>Motivo do estorno (auditoria)</Label>
                      <Input value={baixaMotivo} onChange={(e) => setBaixaMotivo(e.target.value)} className="bg-input border-border" />
                    </div>
                    <div className="space-y-2">
                      <Label>Sua senha</Label>
                      <Input type="password" autoComplete="current-password" value={baixaSenha} onChange={(e) => setBaixaSenha(e.target.value)} className="bg-input border-border" />
                    </div>
                  </>
                )}
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setBaixa(null)}>Cancelar</Button>
                  <Button onClick={confirmarBaixa} disabled={processando}>
                    {processando ? "Processando..." : baixa.tipo === "pagar" ? "Confirmar pagamento" : "Estornar"}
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