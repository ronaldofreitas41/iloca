"use client";

import { useFuncoesDoPlano } from "@/lib/permissoes-client";
import { PlanoManutencao } from "@/components/modules/plano-manutencao";
import { VendaAtivo } from "@/components/modules/venda-ativo";
import { HistoricoVeiculo, arquivado, DIAS_ATE_ARQUIVAR } from "@/components/modules/historico-veiculo";
import { BotaoCamera } from "@/components/ui/botao-camera";
import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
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
import { Truck, Plus, Search, Edit, Trash2, Menu, X, AlertTriangle, Wrench } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import {
  Equipamento,
  FormVeiculo,
  FormImplemento,
  EquipamentoApi,
  EmpresaEquipamento,
  Implemento,
  FinanciamentoState,
} from "@/lib/types";
import {
  deleteRegistro,
  formatCurrency,
  formatDate,
  diasAte,
  dataInput,
  chamarApi,
  mensagemErro,
  lerImagemReduzida,
  paginate,
  avisoAtencao,
  avisoErro,
} from "@/lib/utils";
import { PageSizeSelect, PaginationControls } from "@/components/ui/pagination";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import { FinanciamentoForm, MODALIDADES_IMPLEMENTO, financiamentoInicial, payloadFinanciamento } from "@/components/ui/financiamento-form";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";

const POSICOES_FOTO: Array<[string, string]> = [
  ["frente", "Frente"],
  ["traseira", "Traseira"],
  ["lateral_esquerda", "Lateral esquerda"],
  ["lateral_direita", "Lateral direita"],
  ["painel", "Painel"],
  ["interior_cabine", "Interior da cabine"],
];

const veiculoVazio: FormVeiculo = {
  empresa_emitente_id: "",
  placa: "",
  serie: "",
  frota: "",
  tipo: "",
  marca: "",
  modelo: "",
  ano: "",
  renavam: "",
  chassi: "",
  km_atual: "",
  horimetro: "",
  status: "Ativo",
  valor_aquisi__o: "",
  data_aquisicao: "",
  cronotacografo_venc: "",
  inmetro_venc: "",
  outros_nome: "",
  outros_venc: "",
  observacoes: "",
};

const implementoVazio: FormImplemento = { marca: "", modelo: "", ano: "", niev: "", descricao: "", valor_aquisicao: "", data_aquisicao: "" };

function alertasDocumentos(eq: EquipamentoApi) {
  const itens: [string, string | null | undefined][] = [
    ["Cronotacógrafo", eq.cronotacografo_venc],
    ["Inmetro", eq.inmetro_venc],
    [eq.outros_nome || "Outros", eq.outros_venc],
  ];
  return itens
    .map(([nome, data]) => ({ nome, dias: diasAte(data) }))
    .filter((i): i is { nome: string; dias: number } => i.dias !== null && i.dias <= 10);
}

export function Equipamentos() {
  const [equipamentos, setEquipamentos] = useState<EquipamentoApi[]>([]);
  const { autoria } = useAutoria("frota", equipamentos);
  const [empresas, setEmpresas] = useState<EmpresaEquipamento[]>([]);
  const [implementos, setImplementos] = useState<Implemento[]>([]);
  const [search, setSearch] = useState("");
  const [verArquivados, setVerArquivados] = useState(false);
  const [historicoDe, setHistoricoDe] = useState<EquipamentoApi | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<EquipamentoApi | null>(null);
  const [fotos, setFotos] = useState<Record<string, string>>({});
  const [fotosAlteradas, setFotosAlteradas] = useState<Record<string, string | null>>({});
  const [form, setForm] = useState<FormVeiculo>(veiculoVazio);
  const [financeiro, setFinanceiro] = useState<FinanciamentoState>(financiamentoInicial());
  const [salvando, setSalvando] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const temFuncao = useFuncoesDoPlano();
  const [vendendo, setVendendo] = useState<(typeof equipamentos)[number] | null>(null);
  const [planoDe, setPlanoDe] = useState<{ id: string | number; nome: string; km?: number | string | null; hr?: number | string | null } | null>(null);

  // Implemento em edição dentro do veículo
  const [implDialog, setImplDialog] = useState(false);
  const [implVeiculo, setImplVeiculo] = useState("");
  const [salvandoImpl, setSalvandoImpl] = useState(false);
  const [implEditing, setImplEditing] = useState<Implemento | null>(null);
  const [implForm, setImplForm] = useState<FormImplemento>(implementoVazio);
  const [implFinanceiro, setImplFinanceiro] = useState<FinanciamentoState>(financiamentoInicial());

  async function carregar() {
    const [eq, imp] = await Promise.all([
      fetch("/api/equipamentos", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/implementos", { credentials: "include" }).then((r) => r.json()),
    ]);
    setEquipamentos(Array.isArray(eq) ? eq : eq?.data ?? []);
    setImplementos(Array.isArray(imp) ? imp : imp?.data ?? []);
  }

  useEffect(() => {
    carregar().catch((erro) => console.error("Erro ao carregar frota:", erro));
    fetch("/api/empresas/emitentes", { credentials: "include" })
      .then((r) => r.json())
      .then((p) => setEmpresas(Array.isArray(p) ? p : p?.data ?? []))
      .catch((erro) => console.error("Erro ao carregar empresas:", erro));
  }, []);

  const nomeEmpresa = (id?: string | number | null) => {
    const e = empresas.find((x) => String(x.id) === String(id));
    return e ? e.razao_social || e.nome : "-";
  };

  const arquivados = equipamentos.filter(arquivado).length;
  const filtrados = equipamentos.filter((e) => {
    if (arquivado(e) !== verArquivados) return false;
    const termo = search.toLowerCase();
    return [e.placa, e.frota, e.tipo, e.marca, e.modelo, e.status]
      .some((v) => (v?.toLowerCase() || "").includes(termo));
  });
  const { sortedItems, sortKey, sortDirection, toggleSort } = useSortableData(filtrados);
  useEffect(() => setPage(1), [search, pageSize, verArquivados]);
  const paginados = paginate(sortedItems, page, pageSize);
  const selecao = useSelecaoLote(sortedItems.map((x) => x.id));

  function novo() {
    setEditing(null);
    setFotos({});
    setFotosAlteradas({});
    setForm(veiculoVazio);
    setFinanceiro(financiamentoInicial());
    setDialogOpen(true);
  }

  async function escolherFoto(chave: string, arquivo?: File) {
    if (!arquivo) return;
    try {
      const imagem = await lerImagemReduzida(arquivo);
      setFotos((atual) => ({ ...atual, [chave]: imagem }));
      setFotosAlteradas((atual) => ({ ...atual, [chave]: imagem }));
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível carregar a foto."));
    }
  }

  function removerFoto(chave: string) {
    setFotos((atual) => {
      const { [chave]: _removida, ...resto } = atual;
      return resto;
    });
    setFotosAlteradas((atual) => ({ ...atual, [chave]: null }));
  }

  function editar(eq: EquipamentoApi) {
    setFotos({});
    setFotosAlteradas({});
    fetch(`/api/equipamentos/${eq.id}/fotos`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((r: { data?: Array<{ posicao: string; imagem: string }> }) =>
        setFotos(Object.fromEntries((r.data ?? []).map((f) => [f.posicao, f.imagem]))),
      )
      .catch(() => null);
    setEditing(eq);
    setForm({
      empresa_emitente_id: eq.empresa_emitente_id == null ? "" : String(eq.empresa_emitente_id),
      placa: eq.placa || "",
      serie: (eq as { serie?: string | null }).serie || "",
      frota: eq.frota || "",
      tipo: eq.tipo || "",
      marca: eq.marca || "",
      modelo: eq.modelo || "",
      ano: eq.ano || "",
      renavam: eq.renavam || "",
      chassi: eq.chassi || "",
      km_atual: eq.km_atual == null ? "" : String(eq.km_atual),
      horimetro: eq.horimetro == null ? "" : String(eq.horimetro),
      status: eq.status || "Ativo",
      valor_aquisi__o: eq.valor_aquisi__o == null ? "" : String(eq.valor_aquisi__o),
      data_aquisicao: dataInput(eq.data_aquisicao),
      cronotacografo_venc: dataInput(eq.cronotacografo_venc),
      inmetro_venc: dataInput(eq.inmetro_venc),
      outros_nome: eq.outros_nome || "",
      outros_venc: dataInput(eq.outros_venc),
      observacoes: eq.observacoes || "",
    });
    const financiado = String(eq.situacao_financeira ?? "").toLowerCase().startsWith("financ");
    setFinanceiro({
      ...financiamentoInicial(),
      situacao_financeira: financiado ? "Financiamento" : "Quitado",
      modalidade_financiamento: eq.modalidade_financiamento || "",
      banco_financiamento: eq.banco_financiamento || "",
      entrada: eq.valor_entrada == null ? "" : String(eq.valor_entrada),
      tipo_parcela: String(eq.tipo_parcela ?? "").toLowerCase().startsWith("var") ? "variavel" : "fixa",
      quantidade_parcelas: eq.quantidade_parcelas == null ? "" : String(eq.quantidade_parcelas),
      gerado: financiado && !!eq.financiamento_gerado,
    });
    setDialogOpen(true);
  }

  async function salvar() {
    // veículo novo sem placa nem série recebe o código automático; na edição ele não pode ficar sem identificação
    if (editing && !form.placa.trim() && !form.serie.trim() && !form.frota.trim()) return avisoAtencao("Informe a identificação do veículo (placa, série ou nº da frota).");
    const obrigatorios = [
      ["empresa_emitente_id", "Empresa do grupo"],
      ["chassi", "Chassi"],
      ["renavam", "Renavam"],
      ["modelo", "Modelo"],
      ["tipo", "Tipo"],
      ["km_atual", "KM"],
      ["horimetro", "Horímetro"],
      ["valor_aquisi__o", "Valor de aquisição"],
      ["data_aquisicao", "Data de aquisição"],
    ] as const;
    const faltando = obrigatorios.filter(([chave]) => !String(form[chave] ?? "").trim()).map(([, nome]) => nome);
    if (faltando.length) return avisoAtencao(`Preencha: ${faltando.join(", ")}.`);
    setSalvando(true);
    try {
      const payload = {
        ...form,
        empresa_emitente_id: form.empresa_emitente_id,
        km_atual: form.km_atual === "" ? null : Number(form.km_atual),
        horimetro: form.horimetro === "" ? null : Number(form.horimetro),
        valor_aquisi__o: form.valor_aquisi__o === "" ? null : Number(form.valor_aquisi__o),
        ...payloadFinanciamento(financeiro),
      };
      const salvo = await chamarApi<{ id?: string | number }>(editing ? `/api/equipamentos/${editing.id}` : "/api/equipamentos", editing ? "PUT" : "POST", payload);
      const idVeiculo = editing?.id ?? salvo?.id;
      if (idVeiculo != null && Object.keys(fotosAlteradas).length) {
        await chamarApi(`/api/equipamentos/${idVeiculo}/fotos`, "PUT", { fotos: fotosAlteradas });
      }
      await carregar();
      setDialogOpen(false);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o veículo."));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(id: string | number) {
    if (deletingId !== null) return;
    if (!confirm("Excluir este veículo da frota?")) return;
    setDeletingId(id);
    try {
      if (!(await deleteRegistro(`/api/equipamentos/${id}`))) return;
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir o veículo."));
    } finally {
      setDeletingId(null);
    }
  }

  // ── Implementos ──
  const implementosDoVeiculo = editing
    ? implementos.filter((i) => String(i.equipamento_id) === String(editing.id))
    : [];

  /** Sem veículo informado, o implemento pode ser vinculado (ou não) dentro do próprio formulário. */
  function novoImplemento(veiculoId?: string | number) {
    setImplEditing(null);
    setImplForm(implementoVazio);
    setImplFinanceiro(financiamentoInicial());
    setImplVeiculo(veiculoId == null ? "" : String(veiculoId));
    setImplDialog(true);
  }

  const nomeVeiculo = (id?: string | number | null) => {
    const v = equipamentos.find((e) => String(e.id) === String(id));
    return v ? v.placa || (v as { serie?: string | null }).serie || v.frota || v.modelo || String(v.id) : "";
  };

  function editarImplemento(item: Implemento) {
    setImplEditing(item);
    setImplVeiculo(item.equipamento_id == null ? "" : String(item.equipamento_id));
    setImplForm({
      marca: item.marca || "",
      modelo: item.modelo || "",
      ano: item.ano || "",
      niev: item.niev || "",
      descricao: item.descricao || "",
      valor_aquisicao: item.valor_aquisicao == null ? "" : String(item.valor_aquisicao),
      data_aquisicao: dataInput(item.data_aquisicao),
    });
    const financiado = String(item.situacao_financeira ?? "").toLowerCase().startsWith("financ");
    setImplFinanceiro({
      ...financiamentoInicial(),
      situacao_financeira: financiado ? "Financiamento" : String(item.situacao_financeira ?? "").toLowerCase().startsWith("incluso") ? "Incluso na placa" : "Quitado",
      modalidade_financiamento: item.modalidade_financiamento || "",
      banco_financiamento: item.banco_financiamento || "",
      entrada: item.valor_entrada == null ? "" : String(item.valor_entrada),
      tipo_parcela: String(item.tipo_parcela ?? "").toLowerCase().startsWith("var") ? "variavel" : "fixa",
      quantidade_parcelas: item.quantidade_parcelas == null ? "" : String(item.quantidade_parcelas),
      gerado: financiado && !!item.financiamento_gerado,
    });
    setImplDialog(true);
  }

  async function salvarImplemento() {
    if (salvandoImpl) return;
    if (!implForm.descricao.trim()) return avisoAtencao("Informe o implemento (ex.: PIPA, CONCHA 1M3).");
    if (implFinanceiro.situacao_financeira === "Incluso na placa" && !implVeiculo) {
      return avisoAtencao("Selecione o veículo em que o implemento está incluso.");
    }
    setSalvandoImpl(true);
    try {
      await chamarApi(implEditing ? `/api/implementos/${implEditing.id}` : "/api/implementos", implEditing ? "PUT" : "POST", {
        ...implForm,
        equipamento_id: implVeiculo,
        placa: equipamentos.find((e) => String(e.id) === implVeiculo)?.placa ?? "",
        ...payloadFinanciamento(implFinanceiro),
      });
      await carregar();
      setImplDialog(false);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o implemento."));
    } finally {
      setSalvandoImpl(false);
    }
  }

  async function excluirImplemento(id: string | number) {
    if (!confirm("Excluir este implemento?")) return;
    try {
      if (!(await deleteRegistro(`/api/implementos/${id}`))) return;
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir o implemento."));
    }
  }

  const campo = <K extends keyof FormVeiculo>(chave: K, valor: FormVeiculo[K]) =>
    setForm((atual) => ({ ...atual, [chave]: valor }));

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
              className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2 text-foreground shadow-sm"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}>
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 py-4 backdrop-blur sm:px-6 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="rounded-xl border border-border bg-card p-2 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-bold tracking-tight text-foreground sm:text-2xl">Frota</h1>
          </div>
          <div className="flex gap-2">
            {temFuncao("implementos") && <Button variant="outline" onClick={() => novoImplemento()}>
              <Wrench className="mr-2 h-4 w-4" />
              Novo implemento
            </Button>}
            <Button onClick={novo} className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" />
              Novo veículo
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por placa, frota, tipo, marca, modelo ou status..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-input border-border"
                  />
                </div>
                <PageSizeSelect pageSize={pageSize} onChange={setPageSize} />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Truck className="h-5 w-5 text-primary" />
                {verArquivados ? "Veículos arquivados" : "Veículos cadastrados"} ({filtrados.length})
              </CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setVerArquivados((v) => !v)}>
                  {verArquivados ? "Voltar para a frota" : `Consultar arquivados (${arquivados})`}
                </Button>
                {verArquivados && <span className="text-xs text-muted-foreground">Vendidos há mais de {DIAS_ATE_ARQUIVAR} dias.</span>}
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="frota" nome="veículo" urlDe={(id) => `/api/equipamentos/${id}`} aoConcluir={() => carregar()} />
                <Table>
                  <TableHeader>
                    <TableRow className="border-border">
                      <CabecalhoSelecao selecao={selecao} ids={paginados.map((x) => x.id)} />
                      <SortableTableHead<EquipamentoApi> label="Placa / Frota" sortKey="placa" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(eq) => eq.placa || eq.frota} />
                      <SortableTableHead<EquipamentoApi> label="Empresa" sortKey="empresa" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(eq) => nomeEmpresa(eq.empresa_emitente_id)} />
                      <SortableTableHead<EquipamentoApi> label="Marca / Modelo" sortKey="marca_modelo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(eq) => `${eq.marca || ""} ${eq.modelo || ""}`} />
                      <SortableTableHead<EquipamentoApi> label="Ano" sortKey="ano" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(eq) => eq.ano} />
                      <SortableTableHead<EquipamentoApi> label="Financeiro" sortKey="situacao_financeira" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(eq) => eq.situacao_financeira} />
                      <TableHead className="text-muted-foreground">Vencimentos</TableHead>
                      <TableHead>Criado por</TableHead>
                  <TableHead className="text-right text-muted-foreground">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginados.map((eq) => {
                      const alertas = alertasDocumentos(eq);
                      return (
                        <TableRow key={eq.id} className="border-border">
                          <CelulaSelecao selecao={selecao} id={eq.id} />
                          <TableCell className="font-bold text-foreground">
                            <div>{eq.placa || (eq as { serie?: string | null }).serie || "-"}</div>
                            <div className="font-mono text-xs text-muted-foreground">Frota: {eq.frota || "-"}</div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{nomeEmpresa(eq.empresa_emitente_id)}</TableCell>
                          <TableCell className="text-xs">
                            <div className="font-medium text-foreground">{eq.marca || "-"}</div>
                            <div className="text-muted-foreground">{eq.modelo || "-"}</div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{eq.ano || "-"}</TableCell>
                          <TableCell className="text-xs">
                            {String(eq.situacao_financeira ?? "").toLowerCase().startsWith("financ")
                              ? `Financiado${eq.modalidade_financiamento ? ` (${eq.modalidade_financiamento})` : ""}`
                              : "Quitado"}
                            {eq.valor_aquisi__o ? (
                              <div className="text-muted-foreground">{formatCurrency(Number(eq.valor_aquisi__o))}</div>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-xs">
                            {alertas.length === 0 ? (
                              <span className="text-muted-foreground">{eq.cronotacografo_venc || eq.inmetro_venc || eq.outros_venc ? "Em dia" : ""}</span>
                            ) : (
                              alertas.map((a) => (
                                <div key={a.nome} className="flex items-center gap-1 text-amber-700">
                                  <AlertTriangle className="h-3 w-3" />
                                  {a.nome}: {a.dias < 0 ? `vencido há ${-a.dias}d` : a.dias === 0 ? "vence hoje" : `vence em ${a.dias}d`}
                                </div>
                              ))
                            )}
                          </TableCell>
                          <TableCell><AutoriaCelula autoria={autoria[String(eq.id)]} /></TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {temFuncao("implementos") && <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" title="Cadastrar implemento neste veículo" onClick={() => novoImplemento(eq.id)}>
                                <Wrench className="mr-1 h-4 w-4" /> Implemento
                              </Button>}
                              <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" title="Plano de manutenção deste veículo" onClick={() => setPlanoDe({ id: eq.id, nome: eq.placa || eq.frota || "veículo", km: eq.km_atual, hr: eq.horimetro })}>
                                Plano
                              </Button>
                              {String(eq.status ?? "").toLowerCase() === "vendido" ? (
                                <>
                                  <span className="rounded bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">Vendido</span>
                                  {temFuncao("historico_veiculo") && <Button variant="outline" size="sm" className="h-8 px-2 text-xs" title="Despesas e manutenções deste veículo" onClick={() => setHistoricoDe(eq)}>
                                    Histórico
                                  </Button>}
                                </>
                              ) : temFuncao("venda_ativo") && (
                                <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" title="Venda de ativo" onClick={() => setVendendo(eq)}>
                                  Vender
                                </Button>
                              )}
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => editar(eq)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" disabled={deletingId !== null} onClick={() => excluir(eq.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <PaginationControls page={page} pageSize={pageSize} total={filtrados.length} onPageChange={setPage} />
            </CardContent>
          </Card>

          {temFuncao("implementos") && (
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-foreground">
                <Wrench className="h-5 w-5 text-primary" />
                Implementos cadastrados ({implementos.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {implementos.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum implemento cadastrado.</p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {implementos.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                      <span>
                        <span className="font-mono text-xs text-muted-foreground">{item.numero}</span>{" "}
                        {[item.descricao, item.marca, item.modelo, item.ano].filter(Boolean).join(" ")}
                        <span className="text-xs text-muted-foreground"> — {nomeVeiculo(item.equipamento_id) || "Sem veículo"}</span>
                      </span>
                      <span className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" aria-label="Editar implemento" onClick={() => editarImplemento(item)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" aria-label="Excluir implemento" onClick={() => excluirImplemento(item.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          )}
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Editar veículo ${editing.placa || (editing as { serie?: string | null }).serie || editing.frota || ""}` : "Novo veículo"}</DialogTitle>
            <DialogDescription>Cadastre todos os veículos das empresas do grupo.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <section className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-3">
                <Label>Empresa do grupo <span className="text-destructive">*</span></Label>
                <Select value={form.empresa_emitente_id} onValueChange={(v) => campo("empresa_emitente_id", v ?? "")}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar empresa" />
                  </SelectTrigger>
                  <SelectContent>
                    {/* Só a empresa principal recebe veículos; a já escolhida num veículo antigo continua aparecendo. */}
                    {empresas.filter((e) => e.tipo !== "secundaria" || String(e.id) === form.empresa_emitente_id).map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>{e.razao_social || e.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Identificação / Placa</Label>
                <Input value={form.placa} maxLength={20} onChange={(e) => campo("placa", e.target.value.toUpperCase())} placeholder="Ex.: ABC1D23 ou TRATOR ESTEIRA" />
              </div>
              <div className="space-y-2">
                <Label>Série</Label>
                <Input value={form.serie} onChange={(e) => campo("serie", e.target.value.toUpperCase())} />
              </div>
              <div className="space-y-2">
                <Label>Renavam <span className="text-destructive">*</span></Label>
                <Input value={form.renavam} onChange={(e) => campo("renavam", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Chassi <span className="text-destructive">*</span></Label>
                <Input value={form.chassi} onChange={(e) => campo("chassi", e.target.value.toUpperCase())} />
              </div>
              <div className="space-y-2">
                <Label>Marca</Label>
                <Input value={form.marca} onChange={(e) => campo("marca", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Modelo <span className="text-destructive">*</span></Label>
                <Input value={form.modelo} onChange={(e) => campo("modelo", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Ano</Label>
                <Input value={form.ano} onChange={(e) => campo("ano", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Tipo <span className="text-destructive">*</span></Label>
                <Input value={form.tipo} onChange={(e) => campo("tipo", e.target.value)} placeholder="Caminhão, carreta..." />
              </div>
              <div className="space-y-2">
                <Label>Nº da frota</Label>
                <Input value={form.frota} placeholder={editing ? "" : "Automático se ficar em branco"} onChange={(e) => campo("frota", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Situação</Label>
                <Select value={form.status} onValueChange={(v) => campo("status", v ?? "Ativo")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Ativo">Ativo</SelectItem>
                    <SelectItem value="Uso da empresa">Uso da empresa</SelectItem>
                    {/* Veículo antigo com outra situação continua mostrando a que já tinha. */}
                    {form.status && !["Ativo", "Uso da empresa"].includes(form.status) && <SelectItem value={form.status}>{form.status}</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>KM <span className="text-destructive">*</span></Label>
                <Input type="number" value={form.km_atual} onChange={(e) => campo("km_atual", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Horímetro <span className="text-destructive">*</span></Label>
                <Input type="number" value={form.horimetro} onChange={(e) => campo("horimetro", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Valor de aquisição (R$) <span className="text-destructive">*</span></Label>
                <InputMoeda value={form.valor_aquisi__o} onValueChange={(v) => campo("valor_aquisi__o", v)} />
              </div>
              <div className="space-y-2">
                <Label>Data de aquisição <span className="text-destructive">*</span></Label>
                <Input type="date" value={form.data_aquisicao} onChange={(e) => campo("data_aquisicao", e.target.value)} />
              </div>
            </section>

            <section className="space-y-3 rounded-lg border border-border p-3">
              <p className="text-sm font-semibold">Fotos do veículo (até 6)</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {POSICOES_FOTO.map(([chave, rotulo]) => {
                  const imagem = fotos[chave];
                  return (
                    <div key={chave} className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">{rotulo}</p>
                      {imagem ? (
                        <div className="relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={imagem} alt={rotulo} className="h-24 w-full rounded-md border border-border object-cover" />
                          <Button type="button" size="icon" variant="destructive" className="absolute right-1 top-1 h-6 w-6" aria-label={`Remover foto ${rotulo}`} onClick={() => removerFoto(chave)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <label className="flex h-24 cursor-pointer items-center justify-center rounded-md border border-dashed border-border text-xs text-muted-foreground hover:bg-muted/40">
                            Adicionar foto
                            <input type="file" accept="image/*" className="hidden" onChange={(e) => { void escolherFoto(chave, e.target.files?.[0]); e.target.value = ""; }} />
                          </label>
                          <BotaoCamera onChange={(e) => { void escolherFoto(chave, e.target.files?.[0]); e.target.value = ""; }} />
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3 rounded-lg border border-border p-3">
              <p className="text-sm font-semibold">Informações financeiras do veículo</p>
              <FinanciamentoForm value={financeiro} onChange={setFinanceiro} />
            </section>

            <section className="space-y-3 rounded-lg border border-border p-3">
              <p className="text-sm font-semibold">Vencimentos (alerta em Pendências 10 dias antes)</p>
              <p className="text-xs text-muted-foreground">Deixe a data em branco para não gerar alerta.</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Cronotacógrafo — vencimento</Label>
                  <Input type="date" value={form.cronotacografo_venc} onChange={(e) => campo("cronotacografo_venc", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Inmetro — vencimento</Label>
                  <Input type="date" value={form.inmetro_venc} onChange={(e) => campo("inmetro_venc", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Outros — descrição</Label>
                  <Input value={form.outros_nome} onChange={(e) => campo("outros_nome", e.target.value)} placeholder="Ex.: licença ambiental" />
                </div>
                <div className="space-y-2 sm:col-start-3">
                  <Label>Outros — vencimento</Label>
                  <Input type="date" value={form.outros_venc} onChange={(e) => campo("outros_venc", e.target.value)} />
                </div>
              </div>
            </section>

            {!temFuncao("implementos") ? null : editing ? (
              <section className="space-y-3 rounded-lg border border-border p-3">
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <Wrench className="h-4 w-4" /> Implementos deste veículo
                  </p>
                  <Button type="button" size="sm" variant="outline" onClick={() => novoImplemento(editing.id)}>
                    <Plus className="mr-1 h-4 w-4" /> Implemento
                  </Button>
                </div>
                {implementosDoVeiculo.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Nenhum implemento cadastrado.</p>
                ) : (
                  <ul className="divide-y divide-border text-sm">
                    {implementosDoVeiculo.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                        <span>
                          <span className="font-mono text-xs text-muted-foreground">{item.numero}</span>{" "}
                          {[item.descricao, item.marca, item.modelo, item.ano].filter(Boolean).join(" ")}
                          {item.niev && <span className="text-xs text-muted-foreground"> — NIEV {item.niev}</span>}
                        </span>
                        <span className="flex gap-1">
                          <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => editarImplemento(item)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => excluirImplemento(item.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : (
              <p className="text-xs text-muted-foreground">Salve o veículo para cadastrar implementos.</p>
            )}

            <div className="space-y-2">
              <Label>Observações</Label>
              <Input value={form.observacoes} onChange={(e) => campo("observacoes", e.target.value)} />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? "Salvando..." : editing ? "Salvar" : "Cadastrar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={implDialog} onOpenChange={setImplDialog}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{implEditing ? "Editar implemento" : "Novo implemento"}</DialogTitle>
            <DialogDescription>Vincule a um veículo (placa ou ID) ou cadastre o implemento avulso.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="impl-nome">Implemento <span className="text-destructive">*</span></Label>
                <Input id="impl-nome" placeholder="Ex.: PIPA, CONCHA 1M3" value={implForm.descricao} onChange={(e) => setImplForm({ ...implForm, descricao: e.target.value.toUpperCase() })} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Veículo</Label>
                <Select value={implVeiculo || "avulso"} onValueChange={(v) => setImplVeiculo(!v || v === "avulso" ? "" : v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sem veículo">{nomeVeiculo(implVeiculo) || "Sem veículo (avulso)"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="avulso">Sem veículo (avulso)</SelectItem>
                    {equipamentos.map((e) => (
                      <SelectItem key={e.id} value={String(e.id)}>{nomeVeiculo(e.id)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Marca</Label>
                <Input value={implForm.marca} onChange={(e) => setImplForm({ ...implForm, marca: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Modelo</Label>
                <Input value={implForm.modelo} onChange={(e) => setImplForm({ ...implForm, modelo: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Ano</Label>
                <Input value={implForm.ano} onChange={(e) => setImplForm({ ...implForm, ano: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Nº NIEV</Label>
                <Input value={implForm.niev} onChange={(e) => setImplForm({ ...implForm, niev: e.target.value })} />
              </div>
            </div>
            <section className="space-y-3 rounded-lg border border-border p-3">
              <p className="text-sm font-semibold">Informações financeiras do implemento</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Valor de aquisição (R$)</Label>
                  <InputMoeda value={implForm.valor_aquisicao} onValueChange={(v) => setImplForm({ ...implForm, valor_aquisicao: v })} />
                </div>
                <div className="space-y-2">
                  <Label>Data de aquisição</Label>
                  <Input type="date" value={implForm.data_aquisicao} onChange={(e) => setImplForm({ ...implForm, data_aquisicao: e.target.value })} />
                </div>
              </div>
              <FinanciamentoForm value={implFinanceiro} onChange={setImplFinanceiro} modalidades={MODALIDADES_IMPLEMENTO} permiteIncluso />
            </section>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setImplDialog(false)}>Cancelar</Button>
              <Button onClick={salvarImplemento} disabled={salvandoImpl}>{salvandoImpl ? "Salvando..." : "Salvar implemento"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <PlanoManutencao veiculo={planoDe} onFechar={() => setPlanoDe(null)} />
      <HistoricoVeiculo veiculo={historicoDe} onFechar={() => setHistoricoDe(null)} />

      <VendaAtivo
        veiculo={vendendo}
        implementos={vendendo ? implementos.filter((i) => String(i.equipamento_id) === String(vendendo.id)) : []}
        onFechar={() => setVendendo(null)}
        onVendido={carregar}
      />
    </div>
  );
}
