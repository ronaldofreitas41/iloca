"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Menu, Search, X, RotateCcw, Download, FileDown, MessageCircle, Eye, Edit, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SortableTableHead, useSortableData } from "@/components/ui/sortable-table";
import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  deleteRegistro,
  formatarData,
  getNomesClientes,
  brParaIso,
  chamarApi,
  mensagemErro,
  lerImagemComprimida,
  avisoAtencao,
  avisoErro,
  avisoSucesso,
} from "@/lib/utils";
import { AnexoFotos } from "../ui/anexo-fotos";
import { fotosDoGrupo, gruposFotos, GRUPOS_FOTOS_LEGADOS } from "@/lib/common";
import { StatusSelect } from "@/components/ui/status-select";
import { compartilharWhatsApp } from "@/lib/whatsapp";
import { Mobilizacao, MobilizacaoForm } from "@/lib/types";
import { generateMobilizacaoPDF } from "../../lib/pdf/pdfMobilizacao";
import { escolherOrientacaoPdf } from "@/lib/pdf/orientacao";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";



/** AAAA-MM-DD (ou ISO completo) → DD/MM/AAAA para exibir no campo de texto. */
function isoParaBr(valor?: string | null) {
  const m = String(valor ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(valor ?? "");
}

const OPCOES_STATUS = [
  { value: "ativo", label: "Em andamento", cor: "bg-amber-100 text-amber-800" },
  { value: "concluido", label: "Concluída", cor: "bg-emerald-100 text-emerald-800" },
  { value: "arquivado", label: "Arquivada", cor: "bg-slate-200 text-slate-700" },
];

const formularioInicial: MobilizacaoForm = {
  equipamento_id: "",
  contrato_id: "",
  contratante: "",
  tipo: "MOBILIZAÇÃO(saída do veículo/equipamento)",
  tipo_equipamento: "",
  placa: "",
  data: "",
  data_chegada: "",
  local_origem: "",
  local_destino: "",
  marca_modelo: "",
  ano: "",
  km: "",
  horimetro: "",
  responsavel: "",
  observacoes: "",
  pneus_por_eixo: {
    "1º Eixo": { pneu: "", rebaba: "", retornado: "Não" },
    "2º Eixo": { pneu: "", rebaba: "", retornado: "Não" },
    "3º Eixo": { pneu: "", rebaba: "", retornado: "Não" },
    "4º Eixo": { pneu: "", rebaba: "", retornado: "Não" },
    Estepe: { pneu: "", rebaba: "", retornado: "Não" },
  },
  estepe: "Não",
  checklist_id: "",
  checklists: [],
  fotos: {
    frente: [],
    traseira: [],
    lateral_esquerda: [],
    lateral_direita: [],
    painel_km: [],
    implementos: [],
    interior_cabine: [],
    macaco_chave: [],
    triangulo_reboque: [],
    cabo_forca: [],
    calco_cones: [],
    outros_acessorios: [],
    avarias: [],
    cnh_motorista: [],
  },
};

export function Mobilizacoes() {
  const [mobilizacoes, setMobilizacoes] = useState<Mobilizacao[]>([]);
  const { autoria } = useAutoria("mobilizacao", mobilizacoes);
  const [nomesClientes, setNomesClientes] = useState<string[]>([]);
  const [busca, setBusca] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editando, setEditando] = useState<Mobilizacao | null>(null);
  const [form, setForm] = useState<MobilizacaoForm>(formularioInicial);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [excluindo, setExcluindo] = useState<string | number | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [checklists, setChecklists] = useState<any[]>([]);
  const [itensChecklistModelo, setItensChecklistModelo] = useState<any[]>([]);
  const [anoFiltro, setAnoFiltro] = useState("todos");
  const [mostrarArquivadas, setMostrarArquivadas] = useState(false);
  const [visualizando, setVisualizando] = useState<Mobilizacao | null>(null);
  const [visualizacaoOpen, setVisualizacaoOpen] = useState(false);
  const [fotosExpandidas, setFotosExpandidas] = useState(false);
  // Atalho: gerar a venda/avaria junto com a desmobilização.
  const [gerarVenda, setGerarVenda] = useState(false);
  const [vendaPlaca, setVendaPlaca] = useState("");
  const [vendaSinal, setVendaSinal] = useState<"+" | "-">("+");
  const [itensVenda, setItensVenda] = useState<{ desc: string; qtd: string; val: string }[]>([{ desc: "", qtd: "1", val: "" }]);


  async function alterarStatus(mobilizacao: Mobilizacao, status: string) {
    await chamarApi(`/api/mobilizacoes/${mobilizacao.id}`, "PATCH", { status });
    await carregar();
  }

  async function enviarWhatsApp(mobilizacao: Mobilizacao) {
    const arquivo = await generateMobilizacaoPDF(mobilizacao, "arquivo");
    await compartilharWhatsApp(
      [
        `*${mobilizacao.codigo || `Mobilização ${mobilizacao.id}`}* — MH3 Rental`,
        `Tipo: ${mobilizacao.tipo ? mobilizacao.tipo.split("(")[0].trim() : "-"}`,
        `Contratante: ${mobilizacao.contratante || "-"}`,
        `Equipamento: ${mobilizacao.marca_modelo || mobilizacao.tipo_equipamento || "-"}`,
        `Origem: ${mobilizacao.local_origem || "-"}`,
        `Destino: ${mobilizacao.local_destino || "-"}`,
        `Saída: ${mobilizacao.data ? String(mobilizacao.data).slice(0, 10).split("-").reverse().join("/") : "-"}`,
        "Segue o PDF da mobilização em anexo.",
      ].join("\n"),
      undefined,
      arquivo,
    );
  }

  /** Soma um modelo de checklist à mobilização (pode adicionar vários; o mesmo modelo não repete). */
  function adicionarChecklist(id: string) {
    if (!id) return;
    const modelo = checklists.find((c) => String(c.id) === id);
    if (!modelo) return;
    setForm((atual) => {
      const lista = atual.checklists ?? [];
      if (lista.some((c) => String(c.id) === id)) return atual;
      const itens = itensChecklistModelo
        .filter((i) => String(i.checklist_id) === id)
        .map((i) => ({ nome: String(i.texto ?? ""), checked: false }));
      return { ...atual, checklists: [...lista, { id, nome: String(modelo.nome ?? ""), itens }] };
    });
  }

  function marcarItemChecklist(idChecklist: string, indice: number, checked: boolean) {
    setForm((atual) => ({
      ...atual,
      checklists: (atual.checklists ?? []).map((c) =>
        c.id !== idChecklist ? c : { ...c, itens: c.itens.map((item, i) => (i === indice ? { ...item, checked } : item)) },
      ),
    }));
  }

  function removerChecklist(idChecklist: string) {
    setForm((atual) => ({ ...atual, checklists: (atual.checklists ?? []).filter((c) => c.id !== idChecklist) }));
  }

  function visualizar(mobilizacao: Mobilizacao) {
    setVisualizando(mobilizacao);
    setVisualizacaoOpen(true);
  }

  async function carregar() {
    try {
      const response = await fetch("/api/mobilizacoes");
      const payload = await response.json();
      setMobilizacoes(Array.isArray(payload) ? payload : payload.data || []);
    } catch (error) {
      console.error("Erro ao carregar mobilizações:", error);
    }
  }

  async function carregarDados() {
    try {
      const [checklistsRes, itensRes] = await Promise.all([fetch("/api/checklists"), fetch("/api/checklist-itens")]);

      if (checklistsRes.ok) {
        const data = await checklistsRes.json();
        setChecklists(Array.isArray(data) ? data : data.data || []);
      }
      if (itensRes.ok) {
        const data = await itensRes.json();
        setItensChecklistModelo(Array.isArray(data) ? data : data.data || []);
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
  }

  useEffect(() => {
    carregar();
    carregarDados();
    getNomesClientes().then(setNomesClientes);
  }, []);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return mobilizacoes.filter((m) => {
      const correspondeBusca =
        !termo ||
        [m.codigo, m.cliente, m.contratante, m.tipo, m.local_origem, m.local_destino, m.responsavel]
          .some((valor) => String(valor ?? "").toLowerCase().includes(termo));

      const ano = m.data ? String(m.data).slice(0, 4) : "";
      const correspondeAno = anoFiltro === "todos" || ano === anoFiltro;

      const arquivada = String(m.status ?? "").toLowerCase() === "arquivado";
      const correspondeStatus = mostrarArquivadas || !arquivada;

      return correspondeBusca && correspondeAno && correspondeStatus;
    });
  }, [mobilizacoes, busca, anoFiltro, mostrarArquivadas]);
  const {
    sortedItems: mobilizacoesOrdenadas,
    sortKey,
    sortDirection,
    toggleSort,
  } = useSortableData(filtradas);
  const selecao = useSelecaoLote(mobilizacoesOrdenadas.map((x) => x.id));

  function alterar(campo: keyof MobilizacaoForm, valor: any) {
    setForm((atual) => ({ ...atual, [campo]: valor }));
  }

  function atualizarPneuEixo(eixo: string, campo: string, valor: string) {
    setForm((atual) => ({
      ...atual,
      pneus_por_eixo: {
        ...atual.pneus_por_eixo,
        [eixo]: {
          ...(atual.pneus_por_eixo?.[eixo] || {}),
          [campo]: valor,
        },
      },
    }));
  }

  /** Inclui o próximo eixo (5º, 6º...) quando o veículo tem mais de 4. */
  function adicionarEixo() {
    setForm((atual) => {
      const eixos = atual.pneus_por_eixo || {};
      const { Estepe, ...numerados } = eixos;
      const proximo = Object.keys(numerados).length + 1;
      return {
        ...atual,
        // o estepe continua sempre por último
        pneus_por_eixo: { ...numerados, [`${proximo}º Eixo`]: { pneu: "", rebaba: "", retornado: "Não" }, ...(Estepe ? { Estepe } : {}) },
      };
    });
  }

  /** Remove um eixo que não vai aparecer; os demais são renumerados em sequência. */
  function removerEixo(eixo: string) {
    setForm((atual) => {
      const restantes = Object.entries(atual.pneus_por_eixo || {}).filter(([nome]) => nome !== eixo);
      if (restantes.length === 0) return atual;
      let numero = 0;
      return {
        ...atual,
        pneus_por_eixo: Object.fromEntries(restantes.map(([nome, dados]) => [nome === "Estepe" ? nome : `${++numero}º Eixo`, dados])),
      };
    });
  }

  async function adicionarFoto(
    grupo: string,
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = event.target.files;

    if (!files || files.length === 0) {
      return;
    }

    const arquivosSelecionados = Array.from(files);

    try {
      const novasFotos = await Promise.all(
        // menores que o padrão: todas as fotos vão no mesmo salvamento
        arquivosSelecionados.map((arquivo) => lerImagemComprimida(arquivo, 1024, 0.6))
      );

      setForm((atual) => ({
        ...atual,
        fotos: {
          ...(atual.fotos || {}),
          [grupo]: [
            ...(atual.fotos?.[grupo] || []),
            ...novasFotos,
          ],
        },
      }));
    } catch (error) {
      console.error("Erro ao processar fotos:", error);
      avisoErro("Não foi possível carregar uma ou mais imagens.");
    }

    event.target.value = "";
  }

  function removerFoto(grupo: string, index: number) {
    setForm((atual) => ({
      ...atual,
      fotos: {
        ...(atual.fotos || {}),
        [grupo]: (atual.fotos?.[grupo] || []).filter(
          (_, i) => i !== index
        ),
      },
    }));
  }

  function novaMobilizacao() {
    setEditando(null);
    setGerarVenda(false); setVendaPlaca(""); setVendaSinal("+");
    setItensVenda([{ desc: "", qtd: "1", val: "" }]);
    setFotosExpandidas(false);
    setForm({
      ...formularioInicial,
      pneus_por_eixo: structuredClone(formularioInicial.pneus_por_eixo),
      fotos: structuredClone(formularioInicial.fotos),
    });
    setDialogOpen(true);
  }

  function editar(mobilizacao: Mobilizacao) {
    setEditando(mobilizacao);
    setGerarVenda(false);
    setFotosExpandidas(true);
    setForm({
      equipamento_id: mobilizacao.equipamento_id,
      contrato_id: mobilizacao.contrato_id,
      contratante: mobilizacao.contratante,
      tipo: mobilizacao.tipo,
      tipo_equipamento: mobilizacao.tipo_equipamento,
      placa: mobilizacao.placa || "",
      data: isoParaBr(mobilizacao.data),
      data_chegada: isoParaBr(mobilizacao.data_chegada),
      local_origem: mobilizacao.local_origem,
      local_destino: mobilizacao.local_destino,
      marca_modelo: mobilizacao.marca_modelo,
      ano: mobilizacao.ano,
      km: mobilizacao.km,
      horimetro: mobilizacao.horimetro || "",
      responsavel: mobilizacao.responsavel,
      observacoes: mobilizacao.observacoes,
      pneus_por_eixo: mobilizacao.pneus_por_eixo
        ? structuredClone(mobilizacao.pneus_por_eixo)
        : structuredClone(formularioInicial.pneus_por_eixo),
      estepe: mobilizacao.estepe || "Não",
      checklist_id: mobilizacao.checklist_id,
      checklists: Array.isArray(mobilizacao.checklists) ? structuredClone(mobilizacao.checklists) : [],
      fotos: (() => {
        const fotos: Record<string, string[]> = mobilizacao.fotos
          ? structuredClone(mobilizacao.fotos)
          : structuredClone(formularioInicial.fotos ?? {});
        for (const [grupo, antigos] of Object.entries(GRUPOS_FOTOS_LEGADOS)) {
          fotos[grupo] = fotosDoGrupo(fotos, grupo);
          for (const antigo of antigos) fotos[antigo] = [];
        }
        return fotos;
      })(),
    });
    setDialogOpen(true);
  }

  async function salvar() {
    if (salvando) return;
    const obrigatorios: [keyof MobilizacaoForm, string][] = [
      ["contratante", "o contratante"],
      ["tipo", "o tipo"],
      ["placa", "a placa"],
      ["marca_modelo", "a marca/modelo"],
      ["local_origem", "o local de origem"],
      ["local_destino", "o local de destino"],
      ["responsavel", "o responsável"],
    ];
    const faltando = obrigatorios.filter(([campo]) => !String(form[campo] ?? "").trim()).map(([, rotulo]) => rotulo);
    const ehDesmob = String(form.tipo || "").toUpperCase().startsWith("DESMOBILIZ");
    const temData = ehDesmob ? !!(String(form.data || "").trim() || String(form.data_chegada || "").trim()) : !!String(form.data || "").trim();
    if (!temData) faltando.push(ehDesmob ? "a data de saída ou a de chegada" : "a data");
    if (faltando.length) {
      return avisoAtencao(`Preencha todos os dados antes de salvar. Falta informar: ${faltando.join(", ")}.`);
    }
    if (nomesClientes.length > 0 && !nomesClientes.includes(String(form.contratante).trim())) {
      return avisoErro("O contratante precisa ser um cliente do cadastro (evita erro de nome em vendas e medições). Escolha na lista ou cadastre o cliente antes.");
    }
    for (const [campo, rotulo] of [["data", "A data de saída"], ["data_chegada", "A data de chegada"]] as const) {
      const valor = String(form[campo] ?? "").trim();
      if (valor && !brParaIso(valor)) return avisoAtencao(`${rotulo} inválida. Use o formato DD/MM/AAAA.`);
    }

    let vendaAvaria: Record<string, unknown> | undefined;
    if (gerarVenda && !editando && ehDesmob) {
      const itens = itensVenda.filter((i) => i.desc.trim() || Number(i.val) > 0);
      if (!vendaPlaca.trim()) return avisoAtencao("Informe a placa da venda/avaria para ela sair na medição.");
      if (!itens.length) return avisoAtencao("Informe ao menos um item da venda/avaria ou desmarque a opção de gerar venda.");
      if (itens.some((i) => !i.desc.trim() || !(Number(i.qtd) > 0) || !(Number(i.val) >= 0))) {
        return avisoErro("Revise os itens da venda/avaria: descrição, quantidade e valor são obrigatórios.");
      }
      vendaAvaria = {
        cliente: form.contratante,
        data: brParaIso(String(form.data || form.data_chegada || "")) ?? undefined,
        avaria: true,
        // Fica disponível na medição desta placa/contratante e já entra nela quando a placa for adicionada.
        em_medicao: true,
        placa_medicao: vendaPlaca.trim().toUpperCase(),
        sinal_medicao: vendaSinal,
        observacoes: `Gerada pela desmobilização — ${form.marca_modelo || ""}`.trim(),
        items: itens.map((i) => ({ desc: i.desc.trim(), qtd: Number(i.qtd), val: Number(i.val), tipo: "Serviço", fonte: "manual" })),
      };
    }

    // o servidor recusa corpos acima de 10 MB
    const tamanhoFotos = Object.values(form.fotos || {}).flat().reduce((soma, foto) => soma + foto.length, 0);
    if (tamanhoFotos > 8_000_000) {
      return avisoAtencao("As fotos passam do limite de um salvamento. Remova algumas e tente novamente.");
    }

    setSalvando(true);
    try {
      const { equipamento_id, contrato_id, ...dadosForm } = form;
      await chamarApi(
        editando ? `/api/mobilizacoes/${editando.id}` : "/api/mobilizacoes",
        editando ? "PUT" : "POST",
        vendaAvaria ? { ...dadosForm, venda_avaria: vendaAvaria } : dadosForm,
      );
      if (vendaAvaria) avisoSucesso("Desmobilização e venda/avaria salvas. A venda já aparece na lista de Vendas.");
      await carregar();
      setDialogOpen(false);
    } catch (error) {
      console.error(error);
      avisoErro(mensagemErro(error, "Não foi possível salvar a mobilização."));
    } finally {
      setSalvando(false);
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
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="text-lg font-bold sm:text-2xl">Mobilização / Desmobilização</h1>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => carregar()}>
              <Download className="mr-2 h-4 w-4" />
              Importar
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setBusca("");
                setAnoFiltro("todos");
                setMostrarArquivadas(false);
              }}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Limpar Tudo
            </Button>
            <Button onClick={novaMobilizacao} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Novas
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-9">
          {/* Descrição e Filtros */}
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por código, cliente..."
                className="pl-9"
                aria-label="Buscar mobilizações"
              />
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Label htmlFor="ano-filtro" className="font-semibold">Filtro por ano:</Label>
                <select
                  id="ano-filtro"
                  value={anoFiltro}
                  onChange={(e) => setAnoFiltro(e.target.value)}
                  className="flex h-9 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="todos">Todos os anos</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Checkbox
                  id="arquivadas"
                  checked={mostrarArquivadas}
                  onCheckedChange={(checked) => setMostrarArquivadas(Boolean(checked))}
                />
                <Label htmlFor="arquivadas" className="text-xs font-semibold text-muted-foreground uppercase cursor-pointer">
                  Mostrar Arquivadas
                </Label>
              </div>
            </div>
          </div>

          {/* Tabela de Mobilizações */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="mobilizacao" nome="mobilização" nomePlural="mobilizações" urlDe={(id) => `/api/mobilizacoes/${id}`} aoConcluir={() => carregar()} />
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <CabecalhoSelecao selecao={selecao} ids={mobilizacoesOrdenadas.map((x) => x.id)} />
                      <SortableTableHead<Mobilizacao> label="Código" sortKey="codigo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.codigo || item.id} />
                      <SortableTableHead<Mobilizacao> label="Tipo" sortKey="tipo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.tipo} />
                      <SortableTableHead<Mobilizacao> label="Tipo de Equipamento" sortKey="tipo_equipamento" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.tipo_equipamento} />
                      <SortableTableHead<Mobilizacao> label="Contratante/Cliente" sortKey="contratante" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.contratante || item.cliente} />
                      <SortableTableHead<Mobilizacao> label="Saída" sortKey="data" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.data} />
                      <SortableTableHead<Mobilizacao> label="Chegada" sortKey="data_chegada" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.data_chegada} />
                      <SortableTableHead<Mobilizacao> label="Ciclo" sortKey="ciclo" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.ciclo || "Contínuo"} />
                      <SortableTableHead<Mobilizacao> label="Status" sortKey="status" activeSortKey={sortKey} direction={sortDirection} onSort={toggleSort} getValue={(item) => item.status || "ativo"} />
                      <TableHead className="text-xs font-semibold uppercase">Criado por</TableHead>
                      <TableHead className="text-right text-xs font-semibold uppercase">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtradas.length > 0 ? (
                      mobilizacoesOrdenadas.map((mobilizacao) => (
                        <TableRow key={String(mobilizacao.id)} className="hover:bg-muted/50 transition-colors">
                          <CelulaSelecao selecao={selecao} id={mobilizacao.id} />
                          <TableCell className="whitespace-nowrap font-medium text-primary">
                            <div className="flex flex-col gap-1">
                              <span>{mobilizacao.codigo || `MOB-${String(mobilizacao.id).padStart(5, "0")}`}</span>
                              <div className="flex gap-1">
                                <Badge variant="secondary" className="text-xs">Rab</Badge>
                                <Badge variant="outline" className="text-xs">Vigente</Badge>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm">{mobilizacao.tipo ? mobilizacao.tipo.split("(")[0].trim() : "-"}</span>
                          </TableCell>
                          <TableCell className="font-semibold">{mobilizacao.tipo_equipamento || "-"}</TableCell>
                          <TableCell className="text-sm">{mobilizacao.contratante || "-"}</TableCell>
                          <TableCell className="text-sm whitespace-nowrap">
                            {mobilizacao.data ? new Date(mobilizacao.data).toLocaleDateString("pt-BR") : "-"}
                          </TableCell>
                          <TableCell className="text-sm whitespace-nowrap">
                            {mobilizacao.data_chegada ? new Date(mobilizacao.data_chegada).toLocaleDateString("pt-BR") : "-"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {mobilizacao.ciclo || "Contínuo"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <StatusSelect
                              value={mobilizacao.status || "ativo"}
                              opcoes={OPCOES_STATUS}
                              onChange={(novo) => alterarStatus(mobilizacao, novo)}
                            />
                          </TableCell>
                          <TableCell>
                            <AutoriaCelula autoria={autoria[String(mobilizacao.id)]} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={async () => {
                                  const orientacao = await escolherOrientacaoPdf({ fotos: true, empresa: true });
                                  if (orientacao) await generateMobilizacaoPDF(mobilizacao, "baixar", orientacao);
                                }}
                                title="Baixar PDF da mobilização"
                                aria-label="Baixar PDF da mobilização"
                                className="h-8 w-8 hover:bg-green-50 hover:text-green-600"
                              >
                                <FileDown className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => enviarWhatsApp(mobilizacao)}
                                title="Compartilhar no WhatsApp"
                                aria-label="Compartilhar no WhatsApp"
                                className="h-8 w-8 text-emerald-600 hover:bg-emerald-50"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => visualizar(mobilizacao)}
                                className="h-8 w-8 hover:bg-blue-50 hover:text-blue-600"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => editar(mobilizacao)}
                                className="h-8 w-8 hover:bg-blue-50 hover:text-yellow-600"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={async () => {
                                  if (!window.confirm("Deseja realmente excluir esta mobilização?")) return;
                                  try {
                                    setExcluindo(mobilizacao.id);
                                    if (!(await deleteRegistro(`/api/mobilizacoes/${mobilizacao.id}`))) return;
                                    await carregar();
                                  } catch (error) {
                                    console.error("Erro ao excluir:", error);
                                    avisoErro("Não foi possível excluir a mobilização.");
                                  } finally {
                                    setExcluindo(null);
                                  }
                                }}
                                disabled={excluindo === mobilizacao.id}
                                className="h-8 w-8 hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={10} className="py-8 text-center text-sm text-muted-foreground">
                          Nenhuma mobilização encontrada.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        disablePointerDismissal
      >
        <DialogContent
          className="max-h-[90vh] overflow-y-auto sm:max-w-4xl"
        >
          <DialogHeader>
            <DialogTitle>
              {editando ? "Editar mobilização" : "Nova mobilização"}
            </DialogTitle>
            <DialogDescription>
              Preencha todos os dados da mobilização do equipamento.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {/* Seção 1: Dados básicos */}
            <div className="space-y-4 border-b pb-4">
              <h3 className="font-semibold text-foreground">Dados da Mobilização</h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo de Operação *</Label>
                  <select
                    id="tipo"
                    value={String(form.tipo || "")}
                    onChange={(e) => alterar("tipo", e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">Selecionar...</option>
                    <option value="MOBILIZAÇÃO(saída do veículo/equipamento)">
                      MOBILIZAÇÃO (saída do veículo/equipamento)
                    </option>
                    <option value="DESMOBILIZAÇÃO">DESMOBILIZAÇÃO</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="data">Data de Saída *</Label>
                  <Input
                    id="data"
                    type="text"
                    dataBr placeholder="DD/MM/AAAA"
                    maxLength={10}
                    value={form.data || ""}
                    onChange={(e) => alterar("data", formatarData(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="data_chegada">Data de Chegada</Label>
                  <Input
                    id="data_chegada"
                    type="text"
                    dataBr placeholder="DD/MM/AAAA"
                    maxLength={10}
                    value={form.data_chegada || ""}
                    onChange={(e) => alterar("data_chegada", formatarData(e.target.value))}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="contratante">Contratante *</Label>
                  <Input
                    id="contratante"
                    type="text"
                    list="mobilizacao-clientes-cadastro"
                    placeholder="Digite para buscar no cadastro de clientes"
                    value={form.contratante || ""}
                    onChange={(e) => alterar("contratante", e.target.value)}
                  />
                  <datalist id="mobilizacao-clientes-cadastro">
                    {nomesClientes.map((nome) => (
                      <option key={nome} value={nome} />
                    ))}
                  </datalist>
                  {nomesClientes.length > 0 && String(form.contratante || "").trim() && !nomesClientes.includes(String(form.contratante).trim()) && (
                    <p className="text-xs text-red-600">Contratante não encontrado no cadastro de clientes. Escolha um da lista.</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="placa" className="text-foreground">
                      Placa *
                    </Label>
                    <Input
                      id="placa"
                      placeholder="Ex: ABC1D23"
                      maxLength={20}
                      value={form.placa || ""}
                      onChange={(e) => alterar("placa", e.target.value.toUpperCase())}
                      className="bg-input border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tipo_equipamento" className="text-foreground">
                      Tipo de Equipamento
                    </Label>
                    <Input
                      id="tipo_equipamento"
                      placeholder="Ex: Caminhão, Empilhadeira, Escavadeira"
                      value={form.tipo_equipamento || ""}
                      onChange={(e) =>
                        alterar("tipo_equipamento", e.target.value)
                      }
                      className="bg-input border-border"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="modelo" className="text-foreground">
                      Marca / Modelo *
                    </Label>
                    <Input
                      id="modelo"
                      placeholder="Marca e modelo do equipamento"
                      value={form.marca_modelo || ""}
                      onChange={(e) =>
                        alterar("marca_modelo", e.target.value)
                      }
                      className="bg-input border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ano" className="text-foreground">
                      Ano
                    </Label>
                    <Input
                      id="ano"
                      placeholder="AAAA"
                      maxLength={4}
                      value={form.ano || ""}
                      onChange={(e) =>
                        alterar("ano", e.target.value.replace(/\D/g, "").slice(0, 4))
                      }
                      className="bg-input border-border"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Seção 2: Locais e KM */}
            <div className="space-y-4 border-b pb-4">
              <h3 className="font-semibold text-foreground">Trajeto</h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="local_origem">Local de Origem *</Label>
                  <Input
                    id="local_origem"
                    value={form.local_origem || ""}
                    onChange={(e) => alterar("local_origem", e.target.value)}
                    placeholder="Ex: Garagem São Paulo"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="local_destino">Local de Destino *</Label>
                  <Input
                    id="local_destino"
                    value={form.local_destino || ""}
                    onChange={(e) => alterar("local_destino", e.target.value)}
                    placeholder="Ex: Obra Rio de Janeiro"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="km">KM Atual (km)</Label>
                  <Input
                    id="km"
                    type="number"
                    step="0.01"
                    value={form.km || ""}
                    onChange={(e) => alterar("km", e.target.value)}
                    placeholder="Ex: 81119"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="horimetro">Horímetro (h)</Label>
                  <Input
                    id="horimetro"
                    type="number"
                    step="0.01"
                    value={form.horimetro || ""}
                    onChange={(e) => alterar("horimetro", e.target.value)}
                    placeholder="Ex: 1250.5"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="responsavel">Responsável *</Label>
                  <Input
                    id="responsavel"
                    value={form.responsavel || ""}
                    onChange={(e) => alterar("responsavel", e.target.value)}
                    placeholder="Nome do responsável"
                  />
                </div>
              </div>
            </div>

            {/* Seção 3: Pneus por Eixo */}
            <div className="space-y-4 border-b pb-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-foreground">Pneus por Eixo</h3>
                <Button type="button" size="sm" variant="outline" onClick={adicionarEixo}>
                  <Plus className="mr-1 h-4 w-4" /> Incluir eixo
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-muted">
                      <th className="border border-border px-3 py-2 text-left text-sm font-semibold">Eixo</th>
                      <th className="border border-border px-3 py-2 text-left text-sm font-semibold">Nº Pneus</th>
                      <th className="border border-border px-3 py-2 text-left text-sm font-semibold">Medida</th>
                      <th className="border border-border px-3 py-2 text-left text-sm font-semibold">Retornado</th>
                      <th className="w-10 border border-border px-2 py-2" aria-label="Remover eixo" />
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(form.pneus_por_eixo || {}).map(([eixo, dados]) => (
                      <tr key={eixo}>
                        <td className="border border-border px-3 py-2 text-sm font-medium">{eixo}</td>
                        <td className="border border-border px-3 py-2">
                          <Input
                            type="text"
                            size={10}
                            value={(dados?.pneu || "")}
                            onChange={(e) => atualizarPneuEixo(eixo, "pneu", e.target.value)}
                            placeholder="Marca/Modelo"
                            className="h-8"
                          />
                        </td>
                        <td className="border border-border px-3 py-2">
                          <Input
                            type="text"
                            size={10}
                            value={(dados?.rebaba || "")}
                            onChange={(e) => atualizarPneuEixo(eixo, "rebaba", e.target.value)}
                            placeholder="Medida"
                            className="h-8"
                          />
                        </td>
                        <td className="border border-border px-3 py-2">
                          <select
                            value={(dados?.retornado || "Não")}
                            onChange={(e) => atualizarPneuEixo(eixo, "retornado", e.target.value)}
                            className="flex h-8 w-full rounded border border-input bg-background px-2 py-1 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <option value="Não">Não</option>
                            <option value="Sim">Sim</option>
                          </select>
                        </td>
                        <td className="border border-border px-1 py-2 text-center">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive"
                            title="Não exibir este eixo"
                            disabled={Object.keys(form.pneus_por_eixo || {}).length <= 1}
                            onClick={() => removerEixo(eixo)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Seção 4: Estepe e Checklist */}
            <div className="space-y-4 border-b pb-4">
              <h3 className="font-semibold text-foreground">Complementos</h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="estepe">Estepe (step)</Label>
                  <select
                    id="estepe"
                    value={form.estepe || "Não"}
                    onChange={(e) => alterar("estepe", e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="Não">Não</option>
                    <option value="Sim">Sim</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checklist_id">Checklists (adicione um ou mais)</Label>
                  <select
                    id="checklist_id"
                    value=""
                    onChange={(e) => adicionarChecklist(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">Adicionar checklist...</option>
                    {checklists
                      .filter((c) => !(form.checklists ?? []).some((x) => String(x.id) === String(c.id)))
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {(form.checklists ?? []).map((cl) => (
                <div key={cl.id} className="space-y-2 rounded-md border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{cl.nome}</p>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remover checklist ${cl.nome}`} onClick={() => removerChecklist(cl.id)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  {cl.itens.length === 0 && <p className="text-xs text-muted-foreground">Este checklist não tem itens cadastrados.</p>}
                  <div className="grid gap-1 sm:grid-cols-2">
                    {cl.itens.map((item, i) => (
                      <label key={i} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={item.checked} onChange={(e) => marcarItemChecklist(cl.id, i, e.target.checked)} />
                        {item.nome}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Atalho: venda/avaria junto com a desmobilização */}
            {!editando && String(form.tipo || "").toUpperCase().startsWith("DESMOBILIZ") && (
              <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50/60 p-4">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={gerarVenda} onChange={(e) => setGerarVenda(e.target.checked)} />
                  Gerar venda/avaria junto com esta desmobilização
                </label>
                {gerarVenda && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Os dois são salvos ao mesmo tempo. A venda usa o contratante acima, entra em Vendas como avaria pendente e sai automaticamente na medição que incluir a placa informada.
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="space-y-1">
                        <Label>Placa da medição <span className="text-destructive">*</span></Label>
                        <Input value={vendaPlaca} onChange={(e) => setVendaPlaca(e.target.value.toUpperCase())} placeholder="Ex.: ABC1D23" />
                      </div>
                      <div className="space-y-1">
                        <Label>Na medição</Label>
                        <select
                          value={vendaSinal}
                          onChange={(e) => setVendaSinal(e.target.value === "-" ? "-" : "+")}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                          <option value="+">+ Acrescenta (cobra do contratante)</option>
                          <option value="-">− Desconta</option>
                        </select>
                      </div>
                    </div>
                    {itensVenda.map((item, i) => (
                      <div key={i} className="grid grid-cols-[1fr_5rem_7rem_auto] items-center gap-2">
                        <Input placeholder="Descrição (ex.: avaria no para-choque)" value={item.desc} onChange={(e) => setItensVenda((a) => a.map((x, j) => (j === i ? { ...x, desc: e.target.value } : x)))} />
                        <Input type="number" min="1" placeholder="Qtd" value={item.qtd} onChange={(e) => setItensVenda((a) => a.map((x, j) => (j === i ? { ...x, qtd: e.target.value } : x)))} />
                        <InputMoeda placeholder="Valor (R$)" value={item.val} onValueChange={(v) => setItensVenda((a) => a.map((x, j) => (j === i ? { ...x, val: v } : x)))} />
                        <Button type="button" variant="ghost" size="icon" aria-label="Remover item" disabled={itensVenda.length === 1} onClick={() => setItensVenda((a) => a.filter((_, j) => j !== i))}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                    <Button type="button" size="sm" variant="outline" onClick={() => setItensVenda((a) => [...a, { desc: "", qtd: "1", val: "" }])}>
                      <Plus className="mr-1 h-4 w-4" /> Adicionar item
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Seção 5: Observações e Fotos */}
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Informações Adicionais</h3>

              <div className="space-y-2">
                <Label htmlFor="observacoes">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={form.observacoes || ""}
                  onChange={(e) => alterar("observacoes", e.target.value)}
                  placeholder="Adicione observações sobre a mobilização..."
                  rows={3}
                />
              </div>
            </div>

            {/* Seção 6: Relatório Fotográfico */}
            <div className="space-y-4 border-t pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-foreground">Relatório Fotográfico</h3>
                  <p className="text-xs text-muted-foreground">
                    Opcional ao criar. Você pode incluir fotos agora ou editar a mobilização depois.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFotosExpandidas((atual) => !atual)}
                >
                  {fotosExpandidas ? (
                    <ChevronUp className="mr-2 h-4 w-4" />
                  ) : (
                    <ChevronDown className="mr-2 h-4 w-4" />
                  )}
                  {fotosExpandidas ? "Ocultar fotos" : "Adicionar fotos agora"}
                </Button>
              </div>
              {fotosExpandidas && (
                <div className="space-y-4">
                  {gruposFotos.map((item: any) => (
                    <AnexoFotos
                      key={item.grupo}
                      id={item.id}
                      grupo={item.grupo}
                      titulo={item.titulo}
                      opcional={item.opcional}
                      previews={form.fotos?.[item.grupo] || []}
                      onAdicionar={adicionarFoto}
                      onRemover={removerFoto}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={salvando}>
              {salvando ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={visualizacaoOpen}
        onOpenChange={setVisualizacaoOpen}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Visualizar mobilização
            </DialogTitle>

            <DialogDescription>
              Detalhes da mobilização selecionada.
            </DialogDescription>
          </DialogHeader>

          {visualizando && (
            <div className="space-y-6 py-4">

              {/* Dados básicos */}
              <div className="space-y-4 border-b pb-4">
                <h3 className="font-semibold">
                  Dados da Mobilização
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>
                    <Label>Tipo de Operação</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.tipo || "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Contratante</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.contratante || "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Tipo de Equipamento</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.tipo_equipamento || "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Marca / Modelo</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.marca_modelo || "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Ano</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.ano || "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Responsável</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.responsavel || "-"}
                    </div>
                  </div>

                </div>
              </div>

              {/* Trajeto */}
              <div className="space-y-4 border-b pb-4">
                <h3 className="font-semibold">
                  Trajeto
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>
                    <Label>Local de Origem</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.local_origem || "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Local de Destino</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.local_destino || "-"}
                    </div>
                  </div>

                  <div>
                    <Label>KM</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.km ?? "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Horímetro</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.horimetro ?? "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Data de Saída</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.data
                        ? new Date(visualizando.data).toLocaleDateString("pt-BR")
                        : "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Data de Chegada</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.data_chegada
                        ? new Date(visualizando.data_chegada).toLocaleDateString("pt-BR")
                        : "-"}
                    </div>
                  </div>

                </div>
              </div>

              {/* Pneus */}
              <div className="space-y-4 border-b pb-4">
                <h3 className="font-semibold">
                  Pneus por Eixo
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-muted">
                        <th className="border px-3 py-2 text-left text-sm">
                          Eixo
                        </th>
                        <th className="border px-3 py-2 text-left text-sm">
                          Pneu
                        </th>
                        <th className="border px-3 py-2 text-left text-sm">
                          Medida
                        </th>
                        <th className="border px-3 py-2 text-left text-sm">
                          Retornado
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {Object.entries(
                        visualizando.pneus_por_eixo || {}
                      ).map(([eixo, dados]: [string, any]) => (
                        <tr key={eixo}>
                          <td className="border px-3 py-2 text-sm font-medium">
                            {eixo}
                          </td>

                          <td className="border px-3 py-2 text-sm">
                            {dados?.pneu || "-"}
                          </td>

                          <td className="border px-3 py-2 text-sm">
                            {dados?.rebaba || "-"}
                          </td>

                          <td className="border px-3 py-2 text-sm">
                            {dados?.retornado || "Não"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Complementos */}
              <div className="space-y-4 border-b pb-4">
                <h3 className="font-semibold">
                  Complementos
                </h3>

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>
                    <Label>Checklists</Label>
                    <div className="mt-1 space-y-2 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {Array.isArray(visualizando.checklists) && visualizando.checklists.length
                        ? visualizando.checklists.map((cl) => (
                            <div key={cl.id}>
                              <p className="font-medium">{cl.nome}</p>
                              {cl.itens.map((item, i) => (
                                <p key={i} className="text-xs">{item.checked ? "☑" : "☐"} {item.nome}</p>
                              ))}
                            </div>
                          ))
                        : "-"}
                    </div>
                  </div>

                  <div>
                    <Label>Estepe</Label>
                    <div className="mt-1 rounded-md border bg-muted/30 px-3 py-2 text-sm">
                      {visualizando.estepe || "Não"}
                    </div>
                  </div>

                </div>
              </div>

              {/* Observações */}
              <div className="space-y-2">
                <Label>Observações</Label>

                <div className="min-h-20 rounded-md border bg-muted/30 px-3 py-2 text-sm whitespace-pre-wrap">
                  {visualizando.observacoes || "Nenhuma observação."}
                </div>
              </div>

              {/* Fotos */}
              <div className="space-y-4">
                <h3 className="font-semibold">
                  Relatório Fotográfico
                </h3>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {Object.entries(
                    visualizando.fotos || {}
                  ).flatMap(([grupo, fotos]: [string, any]) =>
                    (Array.isArray(fotos) ? fotos : []).map(
                      (foto: string, index: number) => (
                        <div
                          key={`${grupo}-${index}`}
                          className="overflow-hidden rounded-lg border bg-muted"
                        >
                          <img
                            src={foto}
                            alt={`Foto ${index + 1}`}
                            className="aspect-square h-full w-full object-cover"
                          />
                        </div>
                      )
                    )
                  )}
                </div>
              </div>

            </div>
          )}

          <div className="flex justify-end border-t pt-4">
            <Button
              variant="outline"
              onClick={() => setVisualizacaoOpen(false)}
            >
              Fechar
            </Button>
          </div>

        </DialogContent>
      </Dialog>
    </div >
  );
}
