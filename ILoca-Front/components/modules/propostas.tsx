"use client";

import { BotaoCamera } from "@/components/ui/botao-camera";
import { NomeCadastroInput, useNomesCadastro, nomeNoCadastro } from "@/components/ui/nome-cadastro-input";
import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
import { ChangeEvent, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { StatusSelect } from "@/components/ui/status-select";
import { compartilharWhatsApp } from "@/lib/whatsapp";
import {
  MessageCircle,
  FileText,
  Plus,
  Search,
  Edit,
  Trash2,
  Menu,
  X,
  Calendar,
  Download,
  ImagePlus,
} from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Proposta, CatalogoFrases, EmpresaOption, EquipamentoOption, FraseSalva } from "@/lib/types";
import { formatarCNPJ } from "@/lib/utils";
import {
  deleteRegistro,
  formatarData,
  formatCurrency,
  normalizarDataParaApi,
  chamarApi,
  mensagemErro,
  paginate,
  lerImagemReduzida,
  avisoAtencao, avisoErro,
} from "@/lib/utils";
import { BotaoLupa, ConsultaDialog } from "@/components/ui/consulta-dialog";
import { PageSizeSelect, PaginationControls } from "@/components/ui/pagination";
import {
  SortableTableHead,
  useSortableData,
} from "@/components/ui/sortable-table";

import { RESPONSABILIDADES_PADRAO, SEGURO_PADRAO } from "@/lib/common";
import { generatePropostaPDF } from "@/lib/pdf/pdfProposta";
import { SEGURO_CONDICOES_FRASES, frasesDoGrupo, garantiaDoTurno, garantiasDaProposta, regimeTurnosFrases, linhasDoTexto, montarClausulaPrazo } from "@/lib/proposta-textos";
import { escolherOrientacaoPdf } from "@/lib/pdf/orientacao";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";
import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { PlacaInput } from "@/components/ui/placa-input";

const initialFormData: Omit<Proposta, "id"> = {
  empresaId: "",
  data: dataHojeFormatada(),
  validade: "",
  contratante: "",
  obra: "",
  veiculo: "",
  modelo: "",
  ano: "",
  qtd: 1,
  cobrancaModo: "fechado",
  turnoFechado: 1,
  valorFechado: 0,
  km: "0",
  horimetro: "0",
  mostrarKmHr: false,
  linhas: [
    // garantia padrão: 1 turno = 200 h, 2 turnos = 300 h, 3 turnos = 400 h (editável por proposta)
    { turno: 1, vh: 0, gar: 200, vm: 0 },
    { turno: 2, vh: 0, gar: 300, vm: 0 },
    { turno: 3, vh: 0, gar: 400, vm: 0 },
  ],
  franquia: "",
  obs: "",
  mobilTipo: "contratante",
  mobilValor: 0,
  desmobilValor: 0,
  mobilObs: "",
  placa: "",
  duracao: "12",
  tempoLocacao: 1,
  multaTipo: "com_multa",
  fidelidade: 6,
  multaPct: 0,
  resp: RESPONSABILIDADES_PADRAO,
  seguro: "",
  ciclo: "01 a 30/31",
  pagamento: "Conforme tratativas com a Contratante",
  criadoEm: "",
  criadoPor: "",
  numero: "",
  email: "",
  fotos: [],
  aprovada: false,
  ctAssinado: false,
  equipsExtra: [],
  temSeguro: "",
  manutTipo: "",
  incluirTurnos: false,
  emitente: "",
  emitenteCnpj: "",
  emitenteCidade: "",
  frasesExcluidas: [],
  frasesPersonalizadas: null,
};

function extrairNumeroProposta(numero?: string | null) {
  const resultado = numero?.match(/(\d+)\s*$/);
  return resultado ? Number.parseInt(resultado[1], 10) : 0;
}

function formatarNumeroProposta(numero: number) {
  return `PROP - ${String(numero).padStart(5, "0")}`;
}

function dataHojeFormatada() {
  const hoje = new Date();
  const dia = String(hoje.getDate()).padStart(2, "0");
  const mes = String(hoje.getMonth() + 1).padStart(2, "0");
  return `${dia}/${mes}/${hoje.getFullYear()}`;
}

/** Lista de frases com botão de seleção: o que estiver desmarcado não sai no PDF. */
function SelecaoFrases({
  titulo,
  frases,
  excluidas,
  onChange,
  editavel,
  catalogo,
}: {
  titulo: string;
  frases: string[];
  excluidas: string[];
  onChange: (lista: string[]) => void;
  /** Quando informado, permite editar, remover e incluir frases manualmente (só nesta proposta). */
  editavel?: { padrao: string[]; personalizada: boolean; onFrases: (lista: string[] | null) => void };
  /** Frases salvas no banco para este grupo: aparecem com caixa de seleção para usar (ou não) nesta proposta. */
  catalogo?: CatalogoFrases;
}) {
  // sempre começa desmarcado; só quem tem "propostas:dizeres" pode marcar (o servidor confere de novo)
  const [salvarNoBanco, setSalvarNoBanco] = useState(false);
  const podeDizeres = usuarioPode(usuarioLogado(), "propostas:dizeres");
  const [editando, setEditando] = useState<number | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");
  const [novoTexto, setNovoTexto] = useState("");
  if (!frases.length && !editavel) return null;
  const fora = new Set(excluidas.map((f) => f.trim()));
  const salvarEdicao = (indice: number) => {
    const novo = textoEdicao.trim();
    if (!novo) return;
    const antiga = frases[indice].trim();
    if (fora.has(antiga)) {
      const lista = new Set(fora);
      lista.delete(antiga);
      lista.add(novo);
      onChange([...lista]);
    }
    editavel?.onFrases(frases.map((f, i) => (i === indice ? novo : f)));
    setEditando(null);
  };
  const adicionar = () => {
    const novo = novoTexto.trim();
    if (!novo) return;
    editavel?.onFrases([...frases, novo]);
    if (catalogo && podeDizeres && salvarNoBanco && !catalogo.itens.some((i) => i.texto.trim() === novo)) void catalogo.salvar(novo);
    setNovoTexto("");
    setSalvarNoBanco(false);
  };
  const alternar = (frase: string, incluir: boolean) => {
    const novo = new Set(fora);
    if (incluir) novo.delete(frase.trim());
    else novo.add(frase.trim());
    onChange([...novo]);
  };
  const marcarTodas = (incluir: boolean) => {
    const novo = new Set(fora);
    for (const frase of frases) {
      if (incluir) novo.delete(frase.trim());
      else novo.add(frase.trim());
    }
    onChange([...novo]);
  };
  const marcadas = frases.filter((f) => !fora.has(f.trim())).length;
  return (
    <div className="space-y-2 rounded-lg border border-border bg-background p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          {titulo} <span className="font-normal normal-case text-muted-foreground">({marcadas} de {frases.length} no PDF)</span>
        </p>
        <div className="flex gap-3 text-xs">
          <button type="button" className="font-medium text-blue-600 hover:text-blue-700" onClick={() => marcarTodas(true)}>Marcar todas</button>
          <button type="button" className="font-medium text-blue-600 hover:text-blue-700" onClick={() => marcarTodas(false)}>Desmarcar todas</button>
        </div>
      </div>
      <ul className="space-y-1.5">
        {frases.map((frase, indice) => {
          const incluida = !fora.has(frase.trim());
          return (
            <li key={`${indice}-${frase.slice(0, 24)}`} className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0"
                checked={incluida}
                onChange={(e) => alternar(frase, e.target.checked)}
                aria-label={`Incluir no PDF: ${frase.slice(0, 60)}`}
              />
              {editavel && editando === indice ? (
                <div className="flex w-full flex-col gap-1.5">
                  <Textarea value={textoEdicao} onChange={(e) => setTextoEdicao(e.target.value)} className="min-h-20 font-mono text-xs leading-5" />
                  <div className="flex gap-3 text-xs">
                    <button type="button" className="font-medium text-blue-600 hover:text-blue-700" onClick={() => salvarEdicao(indice)}>Salvar</button>
                    <button type="button" className="font-medium text-muted-foreground hover:text-foreground" onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </div>
              ) : (
                <>
                  <span className={`flex-1 text-xs leading-5 ${incluida ? "text-foreground" : "text-muted-foreground line-through"}`}>{frase}</span>
                  {editavel && (
                    <span className="flex shrink-0 gap-2 text-xs">
                      <button type="button" className="font-medium text-blue-600 hover:text-blue-700" onClick={() => { setEditando(indice); setTextoEdicao(frase); }}>Editar</button>
                      <button type="button" className="font-medium text-destructive" onClick={() => editavel.onFrases(frases.filter((_, i) => i !== indice))}>Remover</button>
                    </span>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {editavel && (
        <div
          className="space-y-1.5 border-t border-border pt-2"
          // texto digitado sem clicar em "Adicionar item" entra quando o foco sai deste bloco (ex.: ao clicar em
          // Salvar proposta), venha ele do campo de texto ou da caixa "Salvar este item" — e é gravado no banco se ela estiver marcada
          onBlur={(e) => {
            if (e.relatedTarget && e.currentTarget.contains(e.relatedTarget)) return;
            adicionar();
          }}
        >
          <Textarea
            value={novoTexto}
            onChange={(e) => setNovoTexto(e.target.value)}
            placeholder="Digite um item para incluir nesta proposta..."
            className="min-h-16 text-xs leading-5"
          />
          {catalogo && podeDizeres && (
            // o clique na caixa (ou no texto dela) não tira o foco do campo: senão o item entraria antes de a caixa ser marcada
            <label className="flex items-center gap-2 text-xs text-muted-foreground" onMouseDown={(e) => e.preventDefault()}>
              <input type="checkbox" className="h-3.5 w-3.5" checked={salvarNoBanco} onChange={(e) => setSalvarNoBanco(e.target.checked)} />
              Salvar este item para reaproveitar em outras propostas
            </label>
          )}
          <div className="flex flex-wrap gap-3 text-xs">
            <button type="button" className="font-medium text-blue-600 hover:text-blue-700 disabled:opacity-40" disabled={!novoTexto.trim()} onClick={adicionar}>
              Adicionar item
            </button>
            {editavel.personalizada && (
              <button type="button" className="font-medium text-muted-foreground hover:text-foreground" onClick={() => editavel.onFrases(null)}>
                Restaurar lista padrão
              </button>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">Edições e itens marcados valem só para esta proposta; o texto padrão e as frases salvas não mudam.</p>
        </div>
      )}
      {editavel && catalogo && catalogo.itens.length > 0 && (
        <div className="space-y-1.5 border-t border-border pt-2">
          <p className="text-xs font-semibold text-muted-foreground">Frases salvas — marque para usar nesta proposta</p>
          <ul className="space-y-1.5">
            {catalogo.itens.map((item) => {
              const usada = frases.some((f) => f.trim() === item.texto.trim());
              return (
                <li key={item.id} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0"
                    checked={usada}
                    onChange={(e) =>
                      editavel.onFrases(e.target.checked ? [...frases, item.texto] : frases.filter((f) => f.trim() !== item.texto.trim()))
                    }
                    aria-label={`Usar nesta proposta: ${item.texto.slice(0, 60)}`}
                  />
                  <span className="flex-1 text-xs leading-5">{item.texto}</span>
                  {podeDizeres && <button
                    type="button"
                    className="shrink-0 text-xs font-medium text-destructive"
                    onClick={() => confirm("Excluir esta frase salva do banco? As propostas que já a usam não mudam.") && void catalogo.excluir(item.id)}
                  >
                    Excluir do banco
                  </button>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export function Propostas() {
  const [propostas, setPropostas] = useState<Proposta[]>([]);
  const { autoria } = useAutoria("propostas", propostas);
  const [search, setSearch] = useState("");
  const [dataElaboracao, setDataElaboracao] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProposta, setEditingProposta] = useState<Proposta | null>(null);
  const [consultando, setConsultando] = useState<Proposta | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const [formData, setFormData] = useState(initialFormData);

  /** Permite editar/incluir/remover frases de um grupo fixo só nesta proposta (null volta ao padrão). */
  const editavelGrupo = (grupo: "regime" | "seguro") => ({
    padrao: grupo === "regime" ? regimeTurnosFrases(garantiasDaProposta(formData)) : SEGURO_CONDICOES_FRASES,
    personalizada: Array.isArray(formData.frasesPersonalizadas?.[grupo]),
    onFrases: (lista: string[] | null) =>
      setFormData((atual) => {
        const restante = { ...(atual.frasesPersonalizadas ?? {}) };
        if (lista) restante[grupo] = lista;
        else delete restante[grupo];
        return { ...atual, frasesPersonalizadas: Object.keys(restante).length ? restante : null };
      }),
  });
  const [empresas, setEmpresas] = useState<EmpresaOption[]>([]);
  const [equipamentos, setEquipamentos] = useState<EquipamentoOption[]>([]);
  const [informacaoManual, setInformacaoManual] = useState(false);

  const [responsabilidadeTipo, setResponsabilidadeTipo] = useState<
    "mh3" | "contratante"
  >("contratante");
  const [seguroIncluido, setSeguroIncluido] = useState(false);
  const [pagamentoTipo, setPagamentoTipo] = useState<"tratativas" | "outro">(
    "tratativas",
  );
  const [clausulaCustomizada, setClausulaCustomizada] = useState(false);
  const [clausulaTexto, setClausulaTexto] = useState("");
  const [frasesSalvas, setFrasesSalvas] = useState<FraseSalva[]>([]);

  const carregarFrasesSalvas = () =>
    fetch("/api/proposta-frases", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((r: { data?: FraseSalva[] }) => setFrasesSalvas(r.data ?? []))
      .catch(() => null);

  /** Catálogo de um grupo: salva/exclui no banco para reaproveitar em outras propostas. */
  const catalogoDoGrupo = (grupo: string): CatalogoFrases => ({
    itens: frasesSalvas.filter((f) => f.grupo === grupo),
    salvar: async (texto) => {
      try {
        await chamarApi("/api/proposta-frases", "POST", { grupo, texto });
        await carregarFrasesSalvas();
      } catch (erro) {
        avisoErro(mensagemErro(erro, "Não foi possível salvar a frase para reaproveitar."));
      }
    },
    excluir: async (id) => {
      try {
        if (!(await deleteRegistro(`/api/proposta-frases/${id}`))) return;
        await carregarFrasesSalvas();
      } catch (erro) {
        avisoErro(mensagemErro(erro, "Não foi possível excluir a frase."));
      }
    },
  });

  /** Edita/inclui/remove frases de um campo de texto (uma frase por linha) só nesta proposta. */
  const editavelTexto = (aplicar: (texto: string) => void) => ({
    padrao: [] as string[],
    personalizada: false,
    onFrases: (lista: string[] | null) => {
      if (lista) aplicar(lista.join("\n"));
    },
  });

  const proximoNumero =
    Math.max(
      ...propostas.map((proposta) => extrairNumeroProposta(proposta.numero)),
      0,
    ) + 1;

  const OPCOES_STATUS = [
    { value: "analise", label: "Em análise", cor: "bg-amber-100 text-amber-800" },
    { value: "aprovada", label: "Aprovada", cor: "bg-blue-100 text-blue-800" },
  ];

  // "Contrato assinado" não é escolhido aqui: só aparece em proposta que já está marcada como assinada
  const opcoesDaProposta = (proposta: Proposta) =>
    proposta.ctAssinado
      ? [...OPCOES_STATUS, { value: "assinado", label: "Contrato assinado", cor: "bg-emerald-100 text-emerald-800" }]
      : OPCOES_STATUS;

  const statusDaProposta = (proposta: Proposta) =>
    proposta.ctAssinado ? "assinado" : proposta.aprovada ? "aprovada" : "analise";

  async function alterarStatus(proposta: Proposta, status: string) {
    await chamarApi(`/api/propostas/${proposta.id}`, "PATCH", {
      aprovada: status === "aprovada" || status === "assinado",
      ctAssinado: status === "assinado",
    });
    await fetchPropostas();
  }

  async function enviarWhatsApp(proposta: Proposta) {
    const empresaEmitente = empresas.find((empresa) => String(empresa.id) === String(proposta.empresaId)) ?? empresas[0];
    const arquivo = await generatePropostaPDF(
      { ...proposta, empresaLogo: empresaEmitente?.logo, empresaEmitente },
      "arquivo",
    );
    await compartilharWhatsApp(
      [
        `*Proposta ${proposta.numero}* — ${proposta.emitente || ""}`,
        `Contratante: ${proposta.contratante || "-"}`,
        proposta.obra ? `Obra: ${proposta.obra}` : "",
        `Equipamento: ${[proposta.veiculo, proposta.modelo].filter(Boolean).join(" ") || "-"}`,
        proposta.valorFechado
          ? `Valor: ${formatCurrency(proposta.valorFechado)}`
          : "",
        proposta.validade ? `Validade: ${proposta.validade}` : "",
        "Segue o PDF da proposta em anexo.",
      ].filter(Boolean).join("\n"),
      undefined,
      arquivo,
    );
  }

  async function fetchPropostas() {
    try {
      const res = await fetch("/api/propostas");
      const responseData = await res.json();
      setPropostas(
        Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.data)
            ? responseData.data
            : [],
      );
    } catch (error) {
      console.error("Erro ao carregar propostas:", error);
    }
  }

  useEffect(() => {
    fetchPropostas();
    void carregarFrasesSalvas();
    Promise.all([fetch("/api/empresas/emitentes"), fetch("/api/equipamentos")])
      .then(async ([empresasResponse, equipamentosResponse]) => {
        const [empresasPayload, equipamentosPayload] = await Promise.all([
          empresasResponse.json(),
          equipamentosResponse.json(),
        ]);
        setEmpresas(
          Array.isArray(empresasPayload)
            ? empresasPayload
            : empresasPayload.data || [],
        );
        setEquipamentos(
          Array.isArray(equipamentosPayload)
            ? equipamentosPayload
            : equipamentosPayload.data || [],
        );
      })
      .catch((error) =>
        console.error("Erro ao carregar dados da proposta:", error),
      );
  }, []);

  const filteredPropostas = propostas.filter((p) => {
    const term = search.toLowerCase();
    if (dataElaboracao && p.data?.slice(0, 10) !== dataElaboracao) return false;
    return (
      (p.numero?.toLowerCase() || "").includes(term) ||
      (p.contratante?.toLowerCase() || "").includes(term) ||
      (p.obra?.toLowerCase() || "").includes(term) ||
      (p.veiculo?.toLowerCase() || "").includes(term) ||
      (p.modelo?.toLowerCase() || "").includes(term) ||
      (p.email?.toLowerCase() || "").includes(term)
    );
  });

  const {
    sortedItems: sortedPropostas,
    sortKey,
    sortDirection,
    toggleSort,
  } = useSortableData(filteredPropostas, {
    key: "numero",
    direction: "desc",
    getValue: (item) => item.numero || item.id,
  });

  useEffect(() => {
    setPage(1);
  }, [search, dataElaboracao, pageSize]);

  const paginatedPropostas = paginate(sortedPropostas, page, pageSize);
  const selecao = useSelecaoLote(sortedPropostas.map((x) => x.id));

  const openNewProposta = () => {
    setEditingProposta(null);
    setInformacaoManual(false);
    setResponsabilidadeTipo("contratante");
    setSeguroIncluido(false);
    setPagamentoTipo("tratativas");
    setClausulaCustomizada(false);
    setClausulaTexto("");
    setFormData({
      ...initialFormData,
      data: dataHojeFormatada(),
      numero: formatarNumeroProposta(proximoNumero),
    });
    setDialogOpen(true);
  };

  const openEditProposta = (proposta: Proposta) => {
    setEditingProposta(proposta);
    // manual só quando a proposta foi salva com um emitente digitado; sem empresa e sem emitente, não exige o nome ao salvar
    setInformacaoManual(!proposta.empresaId && Boolean(proposta.emitente?.trim()));
    setResponsabilidadeTipo(
      proposta.resp === "Por conta da MH3 Rental." ? "mh3" : "contratante",
    );
    setSeguroIncluido(Boolean(proposta.seguro));
    setPagamentoTipo(
      proposta.pagamento === "Conforme tratativas com a Contratante"
        ? "tratativas"
        : "outro",
    );
    setClausulaCustomizada(Boolean(proposta.clausula?.trim()));
    setClausulaTexto(proposta.clausula || "");
    setFormData({
      emitente: proposta.emitente || "",
      emitenteCnpj: proposta.emitenteCnpj || "",
      emitenteCidade: proposta.emitenteCidade || "",
      empresaId: proposta.empresaId || "",
      data: proposta.data ? proposta.data.split("T")[0].split("-").reverse().join("/") : "",
      validade: proposta.validade ? proposta.validade.split("T")[0].split("-").reverse().join("/") : "",
      contratante: proposta.contratante || "",
      obra: proposta.obra || "",
      veiculo: proposta.veiculo || "",
      modelo: proposta.modelo || "",
      ano: proposta.ano || "",
      qtd: proposta.qtd ?? 1,
      cobrancaModo: proposta.cobrancaModo || "fechado",
      turnoFechado: proposta.turnoFechado ?? 1,
      valorFechado: proposta.valorFechado ?? 0,
      km: proposta.km || "0",
      horimetro: proposta.horimetro || "0",
      mostrarKmHr: proposta.mostrarKmHr ?? true,
      linhas: proposta.linhas?.length
        ? proposta.linhas
        : initialFormData.linhas,
      franquia: proposta.franquia || "",
      obs: proposta.obs || "",
      mobilTipo: proposta.mobilTipo || "contratante",
      mobilValor: proposta.mobilValor ?? 0,
      desmobilValor: proposta.desmobilValor ?? 0,
      mobilObs: proposta.mobilObs ?? "",
      placa: proposta.placa || "",
      duracao: proposta.duracao || "",
      tempoLocacao: proposta.tempoLocacao ?? 1,
      multaTipo: proposta.multaTipo || "com_multa",
      fidelidade: proposta.fidelidade ?? 6,
      multaPct: proposta.multaPct ?? 0,
      resp: proposta.resp || RESPONSABILIDADES_PADRAO,
      seguro: proposta.seguro || "",
      ciclo: proposta.ciclo || "01 a 30/31",
      pagamento: proposta.pagamento || "Conforme tratativas com a Contratante",
      criadoEm: proposta.criadoEm || "",
      criadoPor: proposta.criadoPor || "",
      numero: proposta.numero || "",
      email: proposta.email || "",
      fotos: proposta.fotos || [],
      aprovada: proposta.aprovada ?? false,
      ctAssinado: proposta.ctAssinado ?? false,
      equipsExtra: proposta.equipsExtra || [],
      temSeguro: proposta.temSeguro || "",
      manutTipo: proposta.manutTipo || "",
      incluirTurnos: proposta.incluirTurnos ?? false,
      frasesExcluidas: Array.isArray(proposta.frasesExcluidas) ? proposta.frasesExcluidas : [],
      frasesPersonalizadas: proposta.frasesPersonalizadas ?? null,
    });
    setDialogOpen(true);
  };


  function alterarLinha(turno: number, campo: "vh" | "gar", valor: string) {
    const numero = Number(valor) || 0;
    setFormData((atual) => ({
      ...atual,
      linhas: (atual.linhas || []).map((linha) =>
        linha.turno === turno
          ? {
            ...linha,
            [campo]: numero,
            vm: campo === "vh" ? numero * linha.gar : linha.vh * numero,
          }
          : linha,
      ),
    }));
  }

  function alterarFotos(event: ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(event.target.files || []);
    Promise.all(arquivos.map((arquivo) => lerImagemReduzida(arquivo, 1400, 0.78)))
      .then((fotos) => {
        setFormData((atual) => ({
          ...atual,
          fotos: [...(atual.fotos || []), ...fotos],
        }));
      })
      .catch((erro) => avisoErro(mensagemErro(erro, "Não foi possível carregar a foto.")));
  }
  const clausulaPrazo = montarClausulaPrazo(formData);

  const handleSave = async () => {
    if (informacaoManual && !formData.emitente?.trim()) return avisoAtencao("Informe o nome da empresa emitente.");
    const payload = {
      ...formData,
      data: normalizarDataParaApi(formData.data),
      validade: normalizarDataParaApi(formData.validade),
      resp: formData.resp,
      seguro: seguroIncluido ? formData.seguro || SEGURO_PADRAO : "",
      // "" e {} (e não null) para que "voltar ao padrão" também seja gravado: o servidor ignora campos null
      clausula: clausulaCustomizada ? clausulaTexto : "",
      frasesPersonalizadas: formData.frasesPersonalizadas ?? {},
      frasesExcluidas: formData.frasesExcluidas ?? [],
      // "" (e não null) para que apagar a observação também seja gravado
      mobilObs: formData.mobilObs ?? "",
    };

    try {
      const response = editingProposta
        ? await fetch(`/api/propostas/${editingProposta.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        })
        : await fetch("/api/propostas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const responseData = await response.json().catch(() => null);
        throw new Error(
          responseData?.detail?.message ||
            responseData?.error ||
            "Não foi possível salvar a proposta.",
        );
      }

      await fetchPropostas();
      setDialogOpen(false);
    } catch (error) {
      avisoErro(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a proposta.",
      );
    }
  };

  const handleDelete = async (id: string | number) => {
    if (deletingId !== null) return;
    setDeletingId(id);
    try {
      if (!(await deleteRegistro(`/api/propostas/${id}`))) return;
      setPropostas((prev) => prev.filter((p) => p.id !== id));
      await fetchPropostas();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir a proposta."));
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
        className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"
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
              Propostas
            </h1>
          </div>

          <Button
            onClick={openNewProposta}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2" />
            Nova Proposta
          </Button>
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          {/* Filters */}
          <Card className="bg-card border-border">
            <CardContent className="pt-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por número, contratante, obra, veículo ou modelo..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-9 bg-input border-border"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Label htmlFor="filtro_data" className="whitespace-nowrap text-muted-foreground">
                    Data de elaboração
                  </Label>
                  <Input
                    id="filtro_data"
                    type="date"
                    value={dataElaboracao}
                    onChange={(e) => setDataElaboracao(e.target.value)}
                    className="w-40 bg-input border-border"
                  />
                  <Button type="button" variant="outline" onClick={() => setDataElaboracao(normalizarDataParaApi(dataHojeFormatada()) || "")}>
                    Hoje
                  </Button>
                  {dataElaboracao && (
                    <Button type="button" variant="ghost" onClick={() => setDataElaboracao("")}>
                      Todas
                    </Button>
                  )}
                </div>
                <PageSizeSelect pageSize={pageSize} onChange={setPageSize} />
              </div>
            </CardContent>
          </Card>

          {/* Propostas Table */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Lista de Propostas ({filteredPropostas.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <BarraSelecaoLote selecao={selecao} modulo="propostas" nome="proposta" urlDe={(id) => `/api/propostas/${id}`} aoConcluir={() => fetchPropostas()} />
                <Table>
                  <TableHeader>
                    <TableRow className="border-border">
                      <CabecalhoSelecao selecao={selecao} ids={paginatedPropostas.map((x) => x.id)} />
                      <SortableTableHead<Proposta>
                        label="Número"
                        sortKey="numero"
                        activeSortKey={sortKey}
                        direction={sortDirection}
                        onSort={toggleSort}
                        getValue={(item) => item.numero || item.id}
                      />
                      <SortableTableHead<Proposta>
                        label="Contratante"
                        sortKey="contratante"
                        activeSortKey={sortKey}
                        direction={sortDirection}
                        onSort={toggleSort}
                        getValue={(item) => item.contratante}
                      />
                      <SortableTableHead<Proposta>
                        label="Equipamento / Modelo"
                        sortKey="veiculo"
                        activeSortKey={sortKey}
                        direction={sortDirection}
                        onSort={toggleSort}
                        getValue={(item) => `${item.veiculo} ${item.modelo}`}
                      />
                      <SortableTableHead<Proposta>
                        label="Data de elaboração"
                        sortKey="data"
                        activeSortKey={sortKey}
                        direction={sortDirection}
                        onSort={toggleSort}
                        getValue={(item) => item.data}
                      />
                      <SortableTableHead<Proposta>
                        label="Valor Fechado"
                        sortKey="valorFechado"
                        activeSortKey={sortKey}
                        direction={sortDirection}
                        onSort={toggleSort}
                        getValue={(item) => item.valorFechado}
                      />
                      <TableHead className="text-muted-foreground">Status</TableHead>
                      <TableHead>Criado por</TableHead>
                  <TableHead className="text-muted-foreground text-right">
                        Ações
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedPropostas.map((proposta) => (
                      <TableRow key={proposta.id} className="border-border">
                        <CelulaSelecao selecao={selecao} id={proposta.id} />
                        <TableCell className="font-mono text-xs font-semibold text-foreground">
                          {proposta.numero || proposta.id}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          <div>{proposta.contratante}</div>
                          <div className="text-xs text-muted-foreground">
                            {proposta.email}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="font-semibold text-foreground">{proposta.veiculo || "-"}</div>
                          <div>Modelo: {proposta.modelo || "-"}</div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {proposta.data ? proposta.data.slice(0, 10).split("-").reverse().join("/") : "-"}
                        </TableCell>
                        <TableCell className="text-xs font-medium text-foreground">
                          {proposta.valorFechado
                            ? formatCurrency(proposta.valorFechado)
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <StatusSelect
                            value={statusDaProposta(proposta)}
                            opcoes={opcoesDaProposta(proposta)}
                            disabled={proposta.aprovada === true}
                            onChange={(novo) => alterarStatus(proposta, novo)}
                          />
                          {proposta.aprovada && (
                            <span className="mt-1 block text-[11px] text-muted-foreground">
                              Em contrato: para alterar, devolva pelo contrato
                            </span>
                          )}
                        </TableCell>
                        <TableCell><AutoriaCelula autoria={autoria[String(proposta.id)]} /></TableCell>
                          <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <BotaoLupa titulo="Consultar proposta" onClick={() => setConsultando(proposta)} />
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Compartilhar no WhatsApp"
                              aria-label="Compartilhar no WhatsApp"
                              className="h-8 w-8 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700"
                              onClick={() => enviarWhatsApp(proposta)}
                            >
                              <MessageCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700"
                              onClick={async () => {
                                const orientacao = await escolherOrientacaoPdf();
                                if (!orientacao) return;
                                const empresaEmitente = empresas.find(
                                  (empresa) =>
                                    String(empresa.id) ===
                                    String(proposta.empresaId),
                                ) ?? empresas[0];
                                generatePropostaPDF(
                                  {
                                    ...proposta,
                                    empresaLogo: empresaEmitente?.logo,
                                    empresaEmitente,
                                  },
                                  "baixar",
                                  orientacao,
                                );
                              }}
                              title="Gerar PDF"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={proposta.aprovada ? "Proposta aprovada não pode ser alterada" : "Editar"}
                              aria-label="Editar"
                              className="h-8 w-8 text-blue-600 hover:bg-blue-100 hover:text-blue-600 dark:hover:bg-blue-100"
                              disabled={proposta.aprovada === true}
                              onClick={() => openEditProposta(proposta)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={proposta.aprovada ? "Proposta aprovada não pode ser excluída" : "Excluir"}
                              aria-label="Excluir"
                              className="h-8 w-8 text-destructive hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-100"
                              disabled={deletingId !== null || proposta.aprovada === true}
                              onClick={() => handleDelete(proposta.id)}
                            >
                              {deletingId === proposta.id && (
                                <span className="absolute bottom-0 left-1 h-0.5 w-6 animate-pulse bg-current" />
                              )}
                              <Trash2 className="h-4 w-4" />
                            </Button>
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
                total={filteredPropostas.length}
                onPageChange={setPage}
              />
            </CardContent>
          </Card>
        </main>
      </div>

      <ConsultaDialog
        aberto={!!consultando}
        onFechar={() => setConsultando(null)}
        titulo={consultando ? `Proposta ${consultando.numero || consultando.id}` : "Proposta"}
        descricao={consultando?.contratante}
        secoes={consultando ? [
          {
            titulo: "Geral",
            campos: [
              { rotulo: "Contratante", valor: consultando.contratante },
              { rotulo: "E-mail", valor: consultando.email },
              { rotulo: "Obra", valor: consultando.obra },
              { rotulo: "Emissão", valor: consultando.data },
              { rotulo: "Validade", valor: consultando.validade },
              { rotulo: "Criada por", valor: consultando.criadoPor },
            ],
          },
          {
            titulo: "Equipamento",
            campos: [
              { rotulo: "Equipamento", valor: consultando.veiculo },
              { rotulo: "Modelo", valor: consultando.modelo },
              { rotulo: "Ano", valor: consultando.ano },
              { rotulo: "Quantidade", valor: consultando.qtd },
              { rotulo: "Km", valor: consultando.mostrarKmHr ? consultando.km : "" },
              { rotulo: "Horímetro", valor: consultando.mostrarKmHr ? consultando.horimetro : "" },
              { rotulo: "Franquia", valor: consultando.franquia },
            ],
            tabela: consultando.linhas?.length
              ? {
                  colunas: ["Turno", "Valor/hora", "Garantia", "Valor mensal"],
                  linhas: consultando.linhas.map((l) => [l.turno, formatCurrency(l.vh), l.gar, formatCurrency(l.vm)]),
                }
              : undefined,
          },
          {
            titulo: "Condições comerciais",
            campos: [
              { rotulo: "Cobrança", valor: consultando.cobrancaModo === "hora" ? "Por hora trabalhada" : "Valor fechado (mensal)" },
              { rotulo: "Valor fechado", valor: consultando.valorFechado ? formatCurrency(Number(consultando.valorFechado)) : "" },
              { rotulo: "Mobilização", valor: consultando.mobilValor ? formatCurrency(Number(consultando.mobilValor)) : "" },
              { rotulo: "Placa", valor: consultando.placa || "" },
              { rotulo: "Desmobilização", valor: consultando.desmobilValor ? formatCurrency(Number(consultando.desmobilValor)) : "" },
              { rotulo: "Obs. mob./desmob.", valor: consultando.mobilObs || "" },
              { rotulo: "Duração", valor: consultando.duracao },
              { rotulo: "Tempo de locação", valor: consultando.tempoLocacao },
              { rotulo: "Multa", valor: consultando.multaPct ? `${consultando.multaPct}%` : "" },
              { rotulo: "Responsabilidade", valor: consultando.resp },
              { rotulo: "Seguro", valor: consultando.seguro },
              { rotulo: "Ciclo de medição", valor: consultando.ciclo },
              { rotulo: "Pagamento", valor: consultando.pagamento },
              { rotulo: "Observações", valor: consultando.obs },
            ],
          },
        ] : []}
      />

      {/* Modal / Dialog de Cadastro/Edição */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen} disablePointerDismissal>
        <DialogContent className="w-[calc(100vw-1.5rem)]! max-w-300! max-h-[94vh] overflow-y-auto bg-card border-border p-6 sm:w-[calc(100vw-2rem)]! sm:p-8" onMouseDown={(e) => e.detail > 1 && e.stopPropagation()}>
          <DialogHeader>
            <DialogTitle className="text-foreground">
              {editingProposta ? "Editar Proposta" : "Nova Proposta"}
            </DialogTitle>
            <DialogDescription>
              {editingProposta
                ? "Edite as informações da proposta selecionada."
                : "Preencha os campos abaixo para gerar uma nova proposta."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4 px-1 sm:space-y-7">

            {/* Empresa Emitente*/}
            <div className="rounded-xl border border-border bg-muted/30 p-5 sm:p-6">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-primary">
                Empresa emitente desta proposta
              </p>
              <div className="mb-4 flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2">
                <Checkbox
                  id="informacao-manual"
                  checked={informacaoManual}
                  onCheckedChange={(checked) => {
                    const manual = checked === true;
                    setInformacaoManual(manual);
                    if (manual) {
                      setFormData((atual) => ({ ...atual, empresaId: "" }));
                    }
                  }}
                />
                <Label
                  htmlFor="informacao-manual"
                  className="cursor-pointer text-sm font-medium"
                >
                  Informação manual
                </Label>
              </div>
              {!informacaoManual ? (
                <Select
                  value={formData.empresaId ? String(formData.empresaId) : ""}
                  onValueChange={(value) => {
                    const empresa = empresas.find(
                      (item) => String(item.id) === value,
                    );
                    setFormData((atual) => ({
                      ...atual,
                      empresaId: value,
                      emitente: empresa?.nome || empresa?.razao_social || "",
                      emitenteCnpj: "",
                      emitenteCidade: "",
                    }));
                  }}
                >
                  <SelectTrigger className="bg-input border-border">
                    <SelectValue placeholder="Selecione a empresa cadastrada" />
                  </SelectTrigger>
                  <SelectContent>
                    {empresas.filter((empresa) => empresa.ativo !== false || String(empresa.id) === String(formData.empresaId)).map((empresa) => (
                      <SelectItem
                        key={String(empresa.id)}
                        value={String(empresa.id)}
                      >
                        {empresa.nome || empresa.razao_social || "Empresa"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="space-y-2">
                  <div className="space-y-2">
                    <Label htmlFor="emitente" className="text-foreground">
                      Nome da empresa ou pessoa
                    </Label>
                    <NomeCadastroInput id="emitente" fontes={["clientes"]} value={formData.emitente} onChange={(v) => setFormData((atual) => ({ ...atual, emitente: v }))} placeholder="Nome da empresa ou pessoa" className="bg-input border-border" />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="emitente-cnpj" className="text-foreground">CNPJ</Label>
                      <Input id="emitente-cnpj" inputMode="numeric" value={formData.emitenteCnpj || ""} onChange={(e) => setFormData({ ...formData, emitenteCnpj: formatarCNPJ(e.target.value).slice(0, 18) })} placeholder="00.000.000/0000-00" className="bg-input border-border" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emitente-cidade" className="text-foreground">Cidade</Label>
                      <Input id="emitente-cidade" maxLength={120} value={formData.emitenteCidade || ""} onChange={(e) => setFormData({ ...formData, emitenteCidade: e.target.value })} placeholder="Belo Horizonte/MG" className="bg-input border-border" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/*Empresa Solicitante*/}
            <div className="rounded-xl border border-border bg-muted/30 p-5 sm:p-6">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-primary">
                Empresa Solicitante
              </p>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="contratante" className="text-foreground">
                    Nome da empresa ou pessoa
                  </Label>
                  <NomeCadastroInput id="contratante" fontes={["clientes"]} value={formData.contratante} onChange={(v) => setFormData({ ...formData, contratante: v })} placeholder="Nome da empresa ou pessoa" className="bg-input border-border" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-foreground">
                    E-mail do cliente
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(event) =>
                      setFormData({ ...formData, email: event.target.value })
                    }
                    placeholder="cliente@empresa.com.br"
                    className="bg-input border-border"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="obra" className="text-foreground">
                    Obra
                  </Label>
                  <Input
                    id="obra"
                    type="text"
                    value={formData.obra}
                    onChange={(event) =>
                      setFormData({ ...formData, obra: event.target.value })
                    }
                    placeholder="Mina Brucutu"
                    className="bg-input border-border"
                  />
                </div>
              </div>
            </div>

            {/* Informações da Proposta */}
            <div className="rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-primary">
                Informações da proposta
              </p>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="numero" className="text-foreground">
                    Número Proposta
                  </Label>
                  <Input
                    id="numero"
                    value={formData.numero}
                    readOnly
                    className="bg-input border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="data" className="text-foreground">
                    Data
                  </Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="data"
                      type="text"
                      maxLength={10}
                      value={formData.data}
                      onChange={(e) =>
                        setFormData({ ...formData, data: formatarData(e.target.value) })
                      }
                      className="pl-9 bg-input border-border"
                      dataBr placeholder="DD/MM/AAAA"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="validade" className="text-foreground">
                    Validade
                  </Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="validade"
                      type="text"
                      maxLength={10}
                      value={formData.validade}
                      onChange={(e) =>
                        setFormData({ ...formData, validade: formatarData(e.target.value) })
                      }
                      className="pl-9 bg-input border-border"
                      dataBr placeholder="DD/MM/AAAA"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Equipamento / Veículo */}
            <div className="rounded-xl border border-border bg-muted/20 p-5 sm:p-6 gap-2 space-y-4">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-primary">
                Informações do Equipamento / Veículo
              </p>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="tipo_equipamento" className="text-foreground">
                    Tipo de Equipamento
                  </Label>
                  <Input
                    id="tipo_equipamento"
                    placeholder="Ex: Caminhão, Empilhadeira, Escavadeira"
                    value={formData.veiculo || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, veiculo: e.target.value })
                    }
                    className="bg-input border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="modelo" className="text-foreground">
                    Marca / Modelo
                  </Label>
                  <Input
                    id="modelo"
                    placeholder="Marca e modelo do equipamento"
                    value={formData.modelo}
                    onChange={(e) =>
                      setFormData({ ...formData, modelo: e.target.value })
                    }
                    className="bg-input border-border"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="placa-proposta" className="text-foreground">
                    Placa
                  </Label>
                  <PlacaInput
                    id="placa-proposta"
                    value={formData.placa || ""}
                    options={equipamentos.map((e) => e.placa || "").filter(Boolean)}
                    onValueChange={(placa) =>
                      setFormData((atual) => {
                        // placa da frota: completa tipo, modelo, ano, KM e horímetro que estiverem vazios
                        const eq = equipamentos.find((e) => (e.placa || "").toUpperCase() === placa.toUpperCase());
                        if (!eq) return { ...atual, placa };
                        const vazio = (v: unknown) => v == null || String(v).trim() === "" || String(v) === "0";
                        return {
                          ...atual,
                          placa,
                          veiculo: vazio(atual.veiculo) ? eq.tipo_equipamento || eq.tipo || "" : atual.veiculo,
                          modelo: vazio(atual.modelo) ? [eq.marca, eq.modelo].filter(Boolean).join(" ") : atual.modelo,
                          ano: vazio(atual.ano) ? String(eq.ano ?? "") : atual.ano,
                          km: vazio(atual.km) && eq.km_atual != null ? String(eq.km_atual) : atual.km,
                          horimetro: vazio(atual.horimetro) && eq.horimetro != null ? String(eq.horimetro) : atual.horimetro,
                        };
                      })
                    }
                    placeholder="Selecione ou digite a placa"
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
                    value={formData.ano}
                    onChange={(e) =>
                      setFormData({ ...formData, ano: e.target.value })
                    }
                    className="bg-input border-border"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2">
                <Checkbox
                  id="mostrar-km-horimetro"
                  checked={formData.mostrarKmHr}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, mostrarKmHr: checked === true })
                  }
                />
                <Label
                  htmlFor="mostrar-km-horimetro"
                  className="cursor-pointer text-sm font-medium"
                >
                  Mostrar km e horímetro do equipamento na proposta
                </Label>
              </div>


              {formData.mostrarKmHr && (
                <div className="grid grid-cols-1 gap-5 rounded-lg border border-border bg-muted/20 p-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="km">KM atual do equipamento</Label>
                    <Input
                      id="km"
                      value={formData.km}
                      onChange={(e) =>
                        setFormData({ ...formData, km: e.target.value })
                      }
                      className="bg-muted"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="horimetro">
                      Horímetro atual do equipamento
                    </Label>
                    <Input
                      id="horimetro"
                      value={formData.horimetro}
                      onChange={(e) =>
                        setFormData({ ...formData, horimetro: e.target.value })
                      }
                      className="bg-muted"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Valores */}
            <div className="space-y-5 rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Valores
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Escolha entre cobrança por hora trabalhada ou valor mensal
                  fechado.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div className="space-y-2 md:col-span-2">
                  <Label>Tipo de cobrança</Label>
                  <Select
                    value={formData.cobrancaModo}
                    onValueChange={(value) =>
                      setFormData({ ...formData, cobrancaModo: value })
                    }
                  >
                    <SelectTrigger className="bg-input border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hora">Por hora trabalhada</SelectItem>
                      <SelectItem value="fechado">
                        Valor mensal fechado
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pagamento">Pagamento</Label>
                  <Input
                    id="pagamento"
                    value={formData.pagamento}
                    onChange={(e) =>
                      setFormData({ ...formData, pagamento: e.target.value })
                    }
                    className="bg-input border-border"
                  />
                </div>
              </div>

              {formData.cobrancaModo === "hora" ? (
                <div className="overflow-x-auto">
                  <div className="grid min-w-2xl grid-cols-4 gap-3 text-xs font-semibold text-muted-foreground">
                    <span>Turno</span>
                    <span>Valor da hora (R$)</span>
                    <span>Garantia (h)</span>
                    <span>Valor mensal (R$)</span>
                  </div>
                  <div className="mt-3 space-y-3">
                    {(formData.linhas || []).slice(0, 3).map((linha) => (
                      <div
                        key={linha.turno}
                        className="grid min-w-2xl grid-cols-4 items-center gap-3"
                      >
                        <span className="font-semibold">{linha.turno}</span>
                        <InputMoeda
                          value={linha.vh || ""}
                          onValueChange={(v) => alterarLinha(linha.turno, "vh", v)
                          }
                        />
                        <Input
                          type="number"
                          value={linha.gar || ""}
                          onChange={(e) =>
                            alterarLinha(linha.turno, "gar", e.target.value)
                          }
                        />
                        <Input
                          type="text"
                          value={formatCurrency(linha.vm)}
                          readOnly
                          className="bg-muted"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Quantidade de turnos</Label>
                    <Select
                      value={String(formData.turnoFechado || 1)}
                      onValueChange={(value) =>
                        setFormData({
                          ...formData,
                          turnoFechado: Number(value),
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 turno</SelectItem>
                        <SelectItem value="2">2 turnos</SelectItem>
                        <SelectItem value="3">3 turnos</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      {garantiaDoTurno(formData.turnoFechado)
                        ? `Garantia: ${garantiaDoTurno(formData.turnoFechado)} horas/mês (padrão: 1 turno = 200 h, 2 = 300 h, 3 = 400 h).`
                        : "Informe a garantia de horas nas observações."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="valorFechado">
                      Valor mensal fechado (R$)
                    </Label>
                    <InputMoeda
                      id="valorFechado"
                      value={formData.valorFechado || ""}
                      onValueChange={(v) => setFormData({
                          ...formData,
                          valorFechado: Number(v),
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-primary">
                Franquia
              </p>
              <Label
                htmlFor="franquia"
                className="font-semibold text-foreground"
              >
                Franquia KM/Mês
              </Label>
              <Input
                id="franquia"
                value={formData.franquia}
                onChange={(event) =>
                  setFormData({ ...formData, franquia: event.target.value })
                }
                placeholder="Ex.: 3.500 km/mês"
              />
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <p className="mb-4 text-xs font-bold uppercase tracking-wider text-primary">
                Observações
              </p>
              <Label htmlFor="obs" className="font-semibold text-foreground">
                Observações
              </Label>
              <Textarea
                id="obs"
                value={formData.obs}
                onChange={(event) =>
                  setFormData({ ...formData, obs: event.target.value })
                }
                placeholder="Digite observações adicionais da proposta"
                className="min-h-28 resize-y bg-input border-border"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <Label
                htmlFor="fotos"
                className="flex items-center gap-2 font-semibold text-foreground"
              >
                <ImagePlus className="h-4 w-4 text-primary" /> Fotos da proposta
              </Label>
              <Input
                id="fotos"
                type="file"
                accept="image/*"
                multiple
                onChange={alterarFotos}
              />
              <BotaoCamera onChange={alterarFotos} />
              {formData.fotos && formData.fotos.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {formData.fotos.map((foto, index) => (
                    <div
                      key={`${foto}-${index}`}
                      className="relative overflow-hidden rounded-lg border border-border bg-background"
                    >
                      <img
                        src={foto}
                        alt={`Foto ${index + 1}`}
                        className="h-24 w-full object-cover"
                      />
                      <button
                        type="button"
                        className="absolute right-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white"
                        onClick={() =>
                          setFormData((atual) => ({
                            ...atual,
                            fotos: (atual.fotos || []).filter(
                              (_, fotoIndex) => fotoIndex !== index,
                            ),
                          }))
                        }
                      >
                        x
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-5 rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Mobilização / Desmobilização
              </p>
              <Select
                value={formData.mobilTipo}
                onValueChange={(value) =>
                  setFormData({ ...formData, mobilTipo: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione quem será responsável" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contratante">
                    Por conta da Contratante (informar valor)
                  </SelectItem>
                  <SelectItem value="mh3">Por conta da empresa emitente</SelectItem>
                </SelectContent>
              </Select>
              {formData.mobilTipo === "contratante" && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="mobilValor">
                      Valor da mobilização (R$)
                    </Label>
                    <InputMoeda
                      id="mobilValor"
                      value={formData.mobilValor || ""}
                      onValueChange={(v) => setFormData({
                          ...formData,
                          mobilValor: Number(v),
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="desmobilValor">
                      Valor da desmobilização (R$)
                    </Label>
                    <InputMoeda
                      id="desmobilValor"
                      value={formData.desmobilValor || ""}
                      onValueChange={(v) => setFormData({
                          ...formData,
                          desmobilValor: Number(v),
                        })
                      }
                    />
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="mobilObs">Observação</Label>
                <Textarea
                  id="mobilObs"
                  value={formData.mobilObs || ""}
                  onChange={(e) => setFormData({ ...formData, mobilObs: e.target.value })}
                  placeholder="Ex.: prazo de entrega, local de retirada, condições do transporte"
                  maxLength={2000}
                  className="min-h-20"
                />
              </div>
            </div>

            <div className="space-y-5 rounded-xl border border-border bg-muted/20 p-5 sm:p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Prazo e fidelidade
              </p>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="duracao">Tempo de contrato (meses)</Label>
                  <Input
                    id="duracao"
                    type="number"
                    value={formData.duracao}
                    onChange={(event) =>
                      setFormData({ ...formData, duracao: event.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Multa contratual</Label>
                  <Select
                    value={formData.multaTipo}
                    onValueChange={(value) =>
                      setFormData({ ...formData, multaTipo: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione a condição" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="com_multa">
                        Com multa por rescisão
                      </SelectItem>
                      <SelectItem value="sem_multa">
                        Sem multa de rescisão
                      </SelectItem>
                      <SelectItem value="valores_vigencia">
                        Valores devidos até o final da vigência
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {(formData.multaTipo === "com_multa" || formData.multaTipo === "sem_multa") && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fidelidade">
                      Fidelidade mínima (meses){formData.multaTipo === "sem_multa" && " — opcional"}
                    </Label>
                    <Input
                      id="fidelidade"
                      type="number"
                      value={formData.fidelidade ?? ""}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          fidelidade: Number(event.target.value),
                        })
                      }
                    />
                  </div>
                  {formData.multaTipo === "com_multa" && (
                  <div className="space-y-2">
                    <Label htmlFor="multaPct">Multa por rescisão (%)</Label>
                    <Input
                      id="multaPct"
                      type="number"
                      value={formData.multaPct ?? ""}
                      onChange={(event) =>
                        setFormData({
                          ...formData,
                          multaPct: Number(event.target.value),
                        })
                      }
                    />
                  </div>
                  )}
                  {formData.multaTipo === "sem_multa" && (
                    <p className="self-end text-xs text-muted-foreground">
                      Sem multa por rescisão. Se informar a fidelidade mínima, a proposta exige o pagamento dos aluguéis até o fim dela; deixe 0 para não ter fidelidade.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-6 rounded-xl border border-border bg-muted/20 p-5 sm:space-y-7 sm:p-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="clausula-prazo"
                    className="font-semibold text-foreground"
                  >
                    Cláusula de prazo, fidelidade e rescisão
                  </Label>
                  {clausulaCustomizada && (
                    <button
                      type="button"
                      onClick={() => {
                        setClausulaCustomizada(false);
                        setClausulaTexto("");
                      }}
                      className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Restaurar padrão
                    </button>
                  )}
                </div>
                <Textarea
                  id="clausula-prazo"
                  value={clausulaCustomizada ? clausulaTexto : clausulaPrazo}
                  onChange={(e) => {
                    setClausulaCustomizada(true);
                    setClausulaTexto(e.target.value);
                  }}
                  className="min-h-52 resize-y bg-input border-border font-mono text-xs leading-5 sm:min-h-56"
                />
                <SelecaoFrases
                  titulo="Frases da cláusula de prazo"
                  frases={linhasDoTexto(clausulaCustomizada ? clausulaTexto : clausulaPrazo)}
                  excluidas={formData.frasesExcluidas ?? []}
                  onChange={(lista) => setFormData((atual) => ({ ...atual, frasesExcluidas: lista }))}
                  editavel={{
                    padrao: [],
                    personalizada: clausulaCustomizada,
                    onFrases: (lista) => {
                      if (!lista) {
                        setClausulaCustomizada(false);
                        setClausulaTexto("");
                        return;
                      }
                      setClausulaCustomizada(true);
                      setClausulaTexto(lista.join("\n"));
                    },
                  }}
                  catalogo={catalogoDoGrupo("prazo")}
                />
              </div>

              <div className="space-y-2">
                <Label className="font-semibold text-foreground">
                  Responsabilidades
                </Label>
                <Select
                  value={responsabilidadeTipo}
                  onValueChange={(value) =>
                    setResponsabilidadeTipo(value as "mh3" | "contratante")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mh3">Por conta da empresa emitente</SelectItem>
                    <SelectItem value="contratante">
                      Por conta da Contratante
                    </SelectItem>
                  </SelectContent>
                </Select>
                <Textarea
                  id="resp"
                  value={formData.resp}
                  onChange={(e) =>
                    setFormData({ ...formData, resp: e.target.value })
                  }
                  className="min-h-72 resize-y bg-input border-border font-mono text-xs leading-5 sm:min-h-80"
                />
                <SelecaoFrases
                  titulo="Responsabilidades (item por item)"
                  frases={linhasDoTexto(formData.resp)}
                  excluidas={formData.frasesExcluidas ?? []}
                  onChange={(lista) => setFormData((atual) => ({ ...atual, frasesExcluidas: lista }))}
                  editavel={editavelTexto((texto) => setFormData((atual) => ({ ...atual, resp: texto })))}
                  catalogo={catalogoDoGrupo("responsabilidades")}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="incluir-seguro"
                    checked={seguroIncluido}
                    onCheckedChange={(checked) => {
                      const incluir = checked === true;
                      setSeguroIncluido(incluir);
                      if (incluir && !formData.seguro)
                        setFormData({ ...formData, seguro: SEGURO_PADRAO });
                    }}
                  />
                  <Label
                    htmlFor="incluir-seguro"
                    className="cursor-pointer font-semibold text-foreground"
                  >
                    Incluir seguro na proposta
                  </Label>
                </div>
                {seguroIncluido && (
                  <Textarea
                    id="seguro"
                    value={formData.seguro}
                    onChange={(e) =>
                      setFormData({ ...formData, seguro: e.target.value })
                    }
                    className="min-h-44 resize-y bg-input border-border font-mono text-xs leading-5 sm:min-h-52"
                  />
                )}
                {seguroIncluido && (
                  <>
                    <SelecaoFrases
                      titulo="Itens do seguro"
                      frases={linhasDoTexto(formData.seguro)}
                      excluidas={formData.frasesExcluidas ?? []}
                      onChange={(lista) => setFormData((atual) => ({ ...atual, frasesExcluidas: lista }))}
                      editavel={editavelTexto((texto) => setFormData((atual) => ({ ...atual, seguro: texto })))}
                      catalogo={catalogoDoGrupo("seguro_itens")}
                    />
                    <SelecaoFrases
                      titulo="Condições do seguro"
                      frases={frasesDoGrupo("seguro", formData.frasesPersonalizadas)}
                      excluidas={formData.frasesExcluidas ?? []}
                      onChange={(lista) => setFormData((atual) => ({ ...atual, frasesExcluidas: lista }))}
                      editavel={editavelGrupo("seguro")}
                      catalogo={catalogoDoGrupo("seguro")}
                    />
                  </>
                )}
              </div>

              <SelecaoFrases
                titulo="Regime de turnos e medição (cláusula por cláusula)"
                frases={frasesDoGrupo("regime", formData.frasesPersonalizadas, garantiasDaProposta(formData))}
                excluidas={formData.frasesExcluidas ?? []}
                onChange={(lista) => setFormData((atual) => ({ ...atual, frasesExcluidas: lista }))}
                editavel={editavelGrupo("regime")}
                catalogo={catalogoDoGrupo("regime")}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-muted/20 p-5 sm:p-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Ciclo de medição</Label>
                <Select
                  value={formData.ciclo}
                  onValueChange={(value) =>
                    setFormData({ ...formData, ciclo: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o ciclo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="01 a 30/31">De 01 a 30/31</SelectItem>
                    <SelectItem value="21 a 20">De 21 a 20</SelectItem>
                    <SelectItem value="Conforme calendário do contratante">
                      Conforme calendário do contratante
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Condições de pagamento</Label>
                <Select
                  value={pagamentoTipo}
                  onValueChange={(value) => {
                    const tipo = value as "tratativas" | "outro";
                    setPagamentoTipo(tipo);
                    if (tipo === "tratativas") {
                      setFormData({
                        ...formData,
                        pagamento: "Conforme tratativas com a Contratante",
                      });
                    } else {
                      setFormData({ ...formData, pagamento: "" });
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a condição" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tratativas">
                      Conforme tratativas com a Contratante
                    </SelectItem>
                    <SelectItem value="outro">Outro</SelectItem>
                  </SelectContent>
                </Select>
                {pagamentoTipo === "outro" && (
                  <Input
                    value={formData.pagamento}
                    onChange={(event) =>
                      setFormData({
                        ...formData,
                        pagamento: event.target.value,
                      })
                    }
                    placeholder="Informe a condição de pagamento"
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              className="bg-primary text-primary-foreground"
            >
              {editingProposta ? "Salvar" : "Cadastrar"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
