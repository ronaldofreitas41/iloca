"use client";

import { useAutoria } from "@/lib/use-autoria";
import { AutoriaCelula } from "@/components/ui/autoria-celula";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Ban, Edit, Menu, Plus, Printer, RotateCcw, Search, Trash2, X } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import {
  deleteRegistro,
  formatCurrency,
  formatDate,
  chamarApi,
  mensagemErro,
  avisoAtencao,
  avisoErro,
} from "@/lib/utils";
import { gerarPdfRomaneio } from "@/lib/pdf/pdfRomaneio";
import { escolherOrientacaoPdf } from "@/lib/pdf/orientacao";
import { useFuncoesDoPlano, usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { useSortableData } from "@/components/ui/sortable-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  RomaneioPneus,
  PneuForm,
  AbaPneus,
  PneuCadastro,
  PendenciaReposicao,
  RetornoItem,
} from "@/lib/types";
import { BarraSelecaoLote, CabecalhoSelecao, CelulaSelecao, useSelecaoLote } from "@/components/ui/selecao-lote";

// ─── Tipos ────────────────────────────────────────────────────────────────────

const MODELOS_PNEU = ["Liso", "Borrachudo", "Misto"] as const;
/** Tipo já cadastrado, se for um dos três; senão o usuário precisa escolher no retorno. */
const tipoDoPneu = (modelo?: string | null) => MODELOS_PNEU.find((m) => m.toLowerCase() === modelo?.trim().toLowerCase()) ?? "";

const CONDICOES = [
  { valor: "novo", rotulo: "Novo" },
  { valor: "usado", rotulo: "Usado" },
  { valor: "reformado", rotulo: "Reformado" },
  { valor: "carcaça", rotulo: "Carcaça" },
];

/** Garante a lista de itens: um romaneio sem esse campo não pode derrubar a tela. */
const comItens = (dados: RomaneioPneus[] | undefined): RomaneioPneus[] => (dados ?? []).map((r) => ({ ...r, itens: r.itens ?? [] }));

const ROTULO_SITUACAO: Record<string, { label: string; cor: string }> = {
  estoque: { label: "Em estoque", cor: "bg-emerald-100 text-emerald-700" },
  instalado: { label: "Instalado", cor: "bg-blue-100 text-blue-700" },
  reforma: { label: "Em reforma", cor: "bg-amber-100 text-amber-700" },
  inutilizado: { label: "Inutilizado", cor: "bg-red-100 text-red-700" },
  recusado: { label: "Recusado na reforma", cor: "bg-orange-100 text-orange-700" },
};

function calcularIdade(dot?: string | null): number | null {
  if (!dot || dot.length < 4) return null;
  const ano = parseInt(dot.slice(2, 4));
  if (!parseInt(dot.slice(0, 2)) || !ano) return null;
  return new Date().getFullYear() - (ano < 50 ? 2000 + ano : 1900 + ano);
}

const formularioVazio = (): PneuForm => ({
  numero: "",
  marca: "",
  modelo: "",
  medida: "",
  dot: "",
  numero_serie: "",
  condicao: "novo",
  pct_borracha: "",
  reformas: "",
  valor: "",
  data: new Date().toISOString().slice(0, 10),
  observacao: "",
});

// ─── Componente principal ─────────────────────────────────────────────────────

export function Pneus() {
  const [aba, setAba] = useState<AbaPneus>("estoque");
  const [pneus, setPneus] = useState<PneuCadastro[]>([]);
  const { autoria } = useAutoria("pneus", pneus);
  const [romaneios, setRomaneios] = useState<RomaneioPneus[]>([]);
  const [pendencias, setPendencias] = useState<PendenciaReposicao[]>([]);
  const [search, setSearch] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState("estoque");
  const [filtroCondicao, setFiltroCondicao] = useState("todas");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [usuario, setUsuario] = useState<ReturnType<typeof usuarioLogado>>(null);

  // cadastro / edição (também usado para lançar a entrada de uma pendência)
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PneuCadastro | null>(null);
  const [pendenciaEntrada, setPendenciaEntrada] = useState<PendenciaReposicao | null>(null);
  const [form, setForm] = useState<PneuForm>(formularioVazio());
  const [salvando, setSalvando] = useState(false);

  // inutilização
  const [inutilizando, setInutilizando] = useState<PneuCadastro | null>(null);
  const [motivo, setMotivo] = useState("");

  // romaneio de saída
  const [romaneioOpen, setRomaneioOpen] = useState(false);
  const [selecionados, setSelecionados] = useState<string[]>([]);
  const [romaneioForm, setRomaneioForm] = useState({ reformadora: "", data_saida: new Date().toISOString().slice(0, 10), previsao_retorno: "", observacoes: "" });

  // retorno do romaneio
  const [retornando, setRetornando] = useState<RomaneioPneus | null>(null);
  const [retorno, setRetorno] = useState<Record<string, RetornoItem>>({});

  useEffect(() => setUsuario(usuarioLogado()), []);
  const temFuncao = useFuncoesDoPlano();
  const pode = (chave: string) => usuarioPode(usuario, chave);
  const podeMarca = usuarioPode(usuario, "pneus-editar");

  async function carregarTudo() {
    try {
      const [p, r, pend] = await Promise.all([
        fetch("/api/pneus", { credentials: "include" }).then((x) => x.json()),
        // sem "pneus:romaneio" o servidor recusa: a tela segue sem a lista de romaneios
        fetch("/api/romaneios", { credentials: "include" }).then((x) => (x.ok ? x.json() : { data: [] })),
        fetch("/api/pneu-pendencias", { credentials: "include" }).then((x) => x.json()),
      ]);
      setPneus(Array.isArray(p) ? p : p.data || []);
      setRomaneios(comItens(r.data));
      setPendencias(pend.data || []);
    } catch (erro) {
      console.error("Erro ao carregar pneus:", erro);
    }
  }

  useEffect(() => {
    carregarTudo();
  }, []);

  // Atalho da Gestão à vista: /pneus?retorno=ID ou ?entrada=ID já abre a tela de lançamento.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const romaneio = romaneios.find((r) => String(r.id) === params.get("retorno") && r.status === "aberto");
    const pendencia = pendencias.find((p) => String(p.id) === params.get("entrada") && p.status === "pendente");
    if (!romaneio && !pendencia) return;
    window.history.replaceState(null, "", window.location.pathname);
    setAba(romaneio ? "romaneios" : "pendencias");
    if (romaneio) abrirRetorno(romaneio);
    else if (pendencia) abrirEntrada(pendencia);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [romaneios, pendencias]);

  const pneusEmRomaneio = useMemo(() => {
    const ids = new Set<string>();
    for (const r of romaneios) {
      if (r.status !== "aberto") continue;
      for (const item of r.itens) if (!item.resultado) ids.add(item.pneu_id);
    }
    return ids;
  }, [romaneios]);

  const totais = useMemo(() => ({
    estoque: pneus.filter((p) => p.situacao === "estoque").length,
    instalado: pneus.filter((p) => p.situacao === "instalado").length,
    reforma: pneusEmRomaneio.size,
    inutilizado: pneus.filter((p) => p.situacao === "inutilizado").length,
  }), [pneus, pneusEmRomaneio]);

  const antigos = useMemo(
    () => pneus.filter((p) => p.situacao === "estoque" && (calcularIdade(p.dot) ?? 0) >= 5),
    [pneus],
  );

  const filtrados = useMemo(() => {
    const termo = search.toLowerCase();
    return pneus.filter((p) => {
      const texto = [p.numero, p.codigo, p.marca, p.modelo, p.medida, p.placa].join(" ").toLowerCase();
      const situacao = pneusEmRomaneio.has(p.id) && p.situacao === "estoque" ? "reforma" : p.situacao;
      return (
        texto.includes(termo) &&
        (filtroSituacao === "todas" || situacao === filtroSituacao) &&
        (filtroCondicao === "todas" || p.condicao === filtroCondicao)
      );
    });
  }, [pneus, search, filtroSituacao, filtroCondicao, pneusEmRomaneio]);
  const { sortedItems: pneusOrdenados } = useSortableData(filtrados);
  const selecao = useSelecaoLote(pneusOrdenados.map((x) => x.id));

  // ── Cadastro ──
  function abrirNovo() {
    setEditing(null);
    setPendenciaEntrada(null);
    setForm(formularioVazio());
    setDialogOpen(true);
  }

  function abrirEdicao(p: PneuCadastro) {
    setEditing(p);
    setPendenciaEntrada(null);
    setForm({
      numero: p.numero || "",
      marca: p.marca || "",
      modelo: p.modelo || "",
      medida: p.medida || "",
      dot: p.dot || "",
      numero_serie: p.numero_serie || "",
      condicao: p.condicao || "novo",
      pct_borracha: p.pct_borracha == null ? "" : String(p.pct_borracha),
      reformas: p.reformas ? String(p.reformas) : "",
      valor: p.valor || "",
      data: p.data?.slice(0, 10) || "",
      observacao: p.observacao || "",
    });
    setDialogOpen(true);
  }

  function abrirEntrada(pendencia: PendenciaReposicao) {
    setEditing(null);
    setPendenciaEntrada(pendencia);
    setForm({ ...formularioVazio(), condicao: "carcaça", observacao: `Carcaça da ${pendencia.os_num ?? "OS"} (${pendencia.placa ?? ""})` });
    setDialogOpen(true);
  }

  async function salvar() {
    if (!form.numero.trim()) return avisoAtencao("Informe o número de fogo do pneu.");
    if (!form.marca.trim()) return avisoAtencao("Informe a marca.");
    if (!form.dot.trim()) return avisoAtencao("Informe o DOT do pneu.");
    if (form.valor === "" || !(Number(form.valor) >= 0)) return avisoAtencao("Informe o valor do pneu.");
    if (form.pct_borracha === "") return avisoAtencao("Informe a % de borracha do pneu.");
    setSalvando(true);
    try {
      const payload = { ...form, pct_borracha: form.pct_borracha === "" ? null : Number(form.pct_borracha), reformas: form.reformas === "" ? 0 : Number(form.reformas) };
      if (pendenciaEntrada) {
        await chamarApi(`/api/pneu-pendencias/${pendenciaEntrada.id}/entrada`, "POST", payload);
      } else {
        await chamarApi(editing ? `/api/pneus/${editing.id}` : "/api/pneus", editing ? "PUT" : "POST", payload);
      }
      await carregarTudo();
      setDialogOpen(false);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o pneu."));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(p: PneuCadastro) {
    if (!confirm(`Excluir o pneu ${p.numero}?`)) return;
    try {
      if (!(await deleteRegistro(`/api/pneus/${p.id}`))) return;
      await carregarTudo();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir o pneu."));
    }
  }

  async function confirmarInutilizacao() {
    if (!inutilizando) return;
    if (motivo.trim().length < 5) return avisoAtencao("Informe o motivo (mínimo 5 caracteres).");
    try {
      await chamarApi(`/api/pneus/${inutilizando.id}/inutilizar`, "POST", { motivo });
      setInutilizando(null);
      setMotivo("");
      await carregarTudo();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  // ── Romaneio ──
  function abrirRomaneio() {
    setSelecionados([]);
    setRomaneioForm({ reformadora: "", data_saida: new Date().toISOString().slice(0, 10), previsao_retorno: "", observacoes: "" });
    setRomaneioOpen(true);
  }

  const elegiveis = pneus.filter((p) => p.situacao === "estoque" && !pneusEmRomaneio.has(p.id));

  async function criarRomaneio() {
    if (!romaneioForm.reformadora.trim()) return avisoAtencao("Informe a reformadora.");
    if (!selecionados.length) return avisoAtencao("Selecione ao menos um pneu.");
    try {
      const criado = await chamarApi<{ id: string }>("/api/romaneios", "POST", { ...romaneioForm, pneu_ids: selecionados });
      setRomaneioOpen(false);
      await carregarTudo();
      const lista = await fetch("/api/romaneios", { credentials: "include" }).then((x) => x.json());
      const novo = comItens(lista.data).find((r) => String(r.id) === String(criado.id));
      if (novo) imprimirRomaneio(novo);
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  async function imprimirRomaneio(r: RomaneioPneus) {
    const orientacao = await escolherOrientacaoPdf();
    if (orientacao) await gerarPdfRomaneio(r, orientacao);
  }

  function abrirRetorno(r: RomaneioPneus) {
    setRetornando(r);
    const inicial: Record<string, RetornoItem> = {};
    for (const i of r.itens) {
      if (!i.resultado) inicial[i.id] = { resultado: "", pct_borracha: i.pneu?.pct_borracha == null ? "" : String(i.pneu.pct_borracha), valor_reforma: "", reformas: "", modelo: tipoDoPneu(i.pneu?.modelo) };
    }
    setRetorno(inicial);
  }

  async function salvarRetorno() {
    if (!retornando) return;
    const itens = Object.entries(retorno)
      .filter(([, v]) => v.resultado)
      .map(([id, v]) => ({
        id,
        resultado: v.resultado,
        pct_borracha: v.pct_borracha === "" ? null : Number(v.pct_borracha),
        valor_reforma: v.valor_reforma === "" ? null : Number(v.valor_reforma),
        reformas: v.resultado === "reformado" && v.reformas !== "" ? Number(v.reformas) : undefined,
        modelo: v.resultado === "reformado" ? v.modelo : undefined,
      }));
    if (!itens.length) return avisoAtencao("Marque o resultado (reformado ou recusado) de ao menos um pneu.");
    if (itens.some((i) => i.resultado === "reformado" && !i.modelo)) return avisoAtencao("Informe o tipo (liso, borrachudo ou misto) de cada pneu reformado.");
    try {
      await chamarApi(`/api/romaneios/${retornando.id}`, "PUT", { itens });
      setRetornando(null);
      await carregarTudo();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  async function voltarAoEstoque(p: PneuCadastro) {
    const aviso = p.situacao === "instalado"
      ? `Voltar o pneu ${p.numero} para o estoque? Ele deixa de constar no veículo ${p.placa ?? ""} (a OS não é alterada).`
      : p.situacao === "recusado"
        ? `Voltar o pneu ${p.numero}, recusado na reforma, para o estoque?`
        : `Voltar o pneu ${p.numero} para o estoque? Ele será retirado do romaneio de reforma (o pneu não é excluído).`;
    if (!confirm(aviso)) return;
    try {
      await chamarApi(`/api/pneus/${p.id}/voltar-estoque`, "POST", {});
      await carregarTudo();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  async function excluirRomaneio(r: RomaneioPneus) {
    if (!confirm(`Excluir o romaneio ${r.numero}?`)) return;
    try {
      if (!(await deleteRegistro(`/api/romaneios/${r.id}`))) return;
      await carregarTudo();
    } catch (erro) {
      avisoErro(mensagemErro(erro));
    }
  }

  const pendenciasAbertas = pendencias.filter((p) => p.status === "pendente");
  const romaneiosAbertos = romaneios.filter((r) => r.status === "aberto");

  // a aba de romaneios só aparece para quem tem "pneus:romaneio"
  const abas: [AbaPneus, string, number][] = [
    ["estoque", "Pneus", pneus.length],
    ...(pode("pneus:romaneio") ? [["romaneios", "Romaneios de reforma", romaneiosAbertos.length] as [AbaPneus, string, number]] : []),
    ...(temFuncao("carcacas") ? [["pendencias", "Entradas pendentes", pendenciasAbertas.length] as [AbaPneus, string, number]] : []),
  ];

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-foreground dark:bg-background">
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
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button type="button" onClick={() => setMenuOpen(true)} className="rounded-xl border border-border bg-card p-2 md:hidden">
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="whitespace-nowrap text-lg font-bold text-foreground">Pneus</h1>
          </div>
          <div className="flex gap-2">
            {(pode("pneus:editar") && pode("pneus:romaneio")) && (
              <Button variant="outline" className="h-9 text-sm" onClick={abrirRomaneio}>
                <Printer className="mr-1 h-4 w-4" /> Saída para reformadora
              </Button>
            )}
            {(pode("pneus:criar") && pode("pneus:cadastrar")) && (
              <Button onClick={abrirNovo} className="h-9 rounded-md bg-primary text-sm font-bold text-white hover:bg-primary/90">
                <Plus className="mr-1 h-4 w-4" /> Novo pneu
              </Button>
            )}
          </div>
        </header>

        <main className="w-full space-y-4 p-4 sm:p-6">
          <div role="tablist" className="flex gap-1 border-b border-border">
            {abas.map(([id, rotulo, qtd]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={aba === id}
                onClick={() => setAba(id)}
                className={`border-b-2 px-4 py-2 text-sm font-medium ${aba === id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {rotulo} <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs">{qtd}</span>
              </button>
            ))}
          </div>

          {aba === "estoque" && (
            <>
              {antigos.length > 0 && (
                <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-100 p-4">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold text-amber-700">Pneus em estoque com DOT de 5 anos ou mais ({antigos.length})</p>
                    <p className="text-sm text-amber-700">Pneu a partir de 5 anos de fabricação entra neste alerta.</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
                {([
                  ["Em estoque", totais.estoque, "text-emerald-600"],
                  ["Instalados", totais.instalado, "text-blue-600"],
                  ["Em romaneio de reforma", totais.reforma, "text-amber-600"],
                  ["Inutilizados", totais.inutilizado, "text-red-600"],
                ] as [string, number, string][]).map(([rotulo, valor, cor]) => (
                  <div key={rotulo} className="rounded-lg border border-border bg-card p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{rotulo}</p>
                    <p className={`mt-1 text-2xl font-black ${cor}`}>{valor}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="Buscar nº, código, marca, medida, placa..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 border-border bg-card pl-9 text-xs" />
                </div>
                <Select value={filtroSituacao} onValueChange={(v) => setFiltroSituacao(v ?? "estoque")}>
                  <SelectTrigger className="h-9 w-full border-border bg-card text-xs sm:w-48"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="estoque">Em estoque</SelectItem>
                    <SelectItem value="instalado">Instalados</SelectItem>
                    <SelectItem value="reforma">Em reforma</SelectItem>
                    <SelectItem value="inutilizado">Inutilizados</SelectItem>
                    <SelectItem value="recusado">Recusados na reforma</SelectItem>
                    <SelectItem value="todas">Todas as situações</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filtroCondicao} onValueChange={(v) => setFiltroCondicao(v ?? "todas")}>
                  <SelectTrigger className="h-9 w-full border-border bg-card text-xs sm:w-44"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas as condições</SelectItem>
                    {CONDICOES.map((c) => <SelectItem key={c.valor} value={c.valor}>{c.rotulo}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="overflow-x-auto rounded-lg border border-border bg-card">
                <BarraSelecaoLote selecao={selecao} modulo="pneus" nome="pneu" urlDe={(id) => `/api/pneus/${id}`} aoConcluir={() => carregarTudo()} />
                <Table>
                  <TableHeader>
                    <TableRow>
                      <CabecalhoSelecao selecao={selecao} ids={pneusOrdenados.map((x) => x.id)} />
                      <TableHead>Código</TableHead>
                      <TableHead>Nº</TableHead>
                      <TableHead>Marca / modelo</TableHead>
                      <TableHead>Medida</TableHead>
                      <TableHead>DOT</TableHead>
                      <TableHead>Nº de série</TableHead>
                      <TableHead>Condição</TableHead>
                      <TableHead>% borracha</TableHead>
                      <TableHead>Situação</TableHead>
                      <TableHead>Criado por</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pneusOrdenados.length === 0 && (
                      <TableRow><TableCell colSpan={11} className="py-8 text-center text-muted-foreground">Nenhum pneu encontrado.</TableCell></TableRow>
                    )}
                    {pneusOrdenados.map((p) => {
                      const situacaoExibida = pneusEmRomaneio.has(p.id) && p.situacao === "estoque" ? "reforma" : p.situacao;
                      const badge = ROTULO_SITUACAO[situacaoExibida] ?? { label: situacaoExibida, cor: "bg-gray-100 text-gray-700" };
                      return (
                        <TableRow key={p.id}>
                          <CelulaSelecao selecao={selecao} id={p.id} />
                          <TableCell className="font-mono text-xs">{p.codigo || "-"}</TableCell>
                          <TableCell className="font-semibold">{p.numero}</TableCell>
                          <TableCell className="text-xs">{p.marca} {p.modelo}</TableCell>
                          <TableCell className="text-xs">{p.medida || "-"}</TableCell>
                          <TableCell className="text-xs">{p.dot || "-"}</TableCell>
                          <TableCell className="text-xs">{p.numero_serie || "-"}</TableCell>
                          <TableCell className="text-xs capitalize">
                            {p.condicao}
                            {p.reformas ? <span className="block text-[11px] normal-case text-muted-foreground">{p.reformas}ª reforma</span> : null}
                          </TableCell>
                          <TableCell className="text-xs">{p.pct_borracha == null ? "-" : `${p.pct_borracha}%`}</TableCell>
                          <TableCell>
                            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${badge.cor}`}>{badge.label}</span>
                            {p.placa && p.situacao === "instalado" && <span className="ml-1 text-[11px] text-muted-foreground">{p.placa}</span>}
                          </TableCell>
                          <TableCell><AutoriaCelula autoria={autoria[String(p.id)]} /></TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              {pode("pneus-editar") && p.situacao !== "inutilizado" && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" title="Editar" onClick={() => abrirEdicao(p)}>
                                  <Edit className="h-4 w-4" />
                                </Button>
                              )}
                              {pode("pneus:editar") && pode("pneus:retorno_estoque") && (situacaoExibida === "reforma" || p.situacao === "instalado" || p.situacao === "recusado") && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600" title="Voltar para o estoque" onClick={() => voltarAoEstoque(p)}>
                                  <RotateCcw className="h-4 w-4" />
                                </Button>
                              )}
                              {(pode("pneus:editar") && pode("pneus:inutilizar")) && (p.situacao === "estoque" || p.situacao === "recusado") && !pneusEmRomaneio.has(p.id) && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-amber-600" title="Saída por inutilização" onClick={() => { setInutilizando(p); setMotivo(""); }}>
                                  <Ban className="h-4 w-4" />
                                </Button>
                              )}
                              {pode("pneus-excluir") && p.situacao === "estoque" && (
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Excluir" onClick={() => excluir(p)}>
                                  <Trash2 className="h-4 w-4" />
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
              <p className="text-xs text-muted-foreground">
                Pneus instalados saem do estoque pela OS (troca de pneus) e os vendidos, pela venda/avaria. A saída por inutilização é feita aqui.
              </p>
            </>
          )}

          {aba === "romaneios" && pode("pneus:romaneio") && (
            <div className="space-y-3">
              {romaneios.length === 0 && <p className="py-8 text-center text-muted-foreground">Nenhum romaneio criado.</p>}
              {romaneios.map((r) => (
                <div key={r.id} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{r.numero} — {r.reformadora}</p>
                      <p className="text-xs text-muted-foreground">
                        Saída {formatDate(r.data_saida)} · previsão {formatDate(r.previsao_retorno)} · {r.itens.length} pneu(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.status === "aberto" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
                        {r.status === "aberto" ? "Aguardando retorno" : "Retornado"}
                      </span>
                      <Button size="sm" variant="outline" onClick={() => imprimirRomaneio(r)}><Printer className="mr-1 h-4 w-4" /> Imprimir</Button>
                      {(pode("pneus:editar") && pode("pneus:romaneio_retorno")) && r.status === "aberto" && (
                        <Button size="sm" onClick={() => abrirRetorno(r)}><RotateCcw className="mr-1 h-4 w-4" /> Lançar retorno</Button>
                      )}
                      {pode("pneus-excluir") && r.status === "aberto" && r.itens.every((i) => !i.resultado) && (
                        <Button size="sm" variant="ghost" className="text-destructive" aria-label="Excluir romaneio" onClick={() => excluirRomaneio(r)}><Trash2 className="h-4 w-4" /></Button>
                      )}
                    </div>
                  </div>
                  <ul className="mt-3 divide-y divide-border text-sm">
                    {r.itens.map((i) => (
                      <li key={i.id} className="flex items-center justify-between py-1.5">
                        <span>Nº {i.pneu?.numero} — {i.pneu?.marca} {i.pneu?.medida}</span>
                        <span className="text-xs text-muted-foreground">
                          {i.resultado
                            ? `${i.resultado}${i.pct_borracha != null ? ` · ${i.pct_borracha}% borracha` : ""}${i.valor_reforma ? ` · ${formatCurrency(Number(i.valor_reforma))}` : ""}`
                            : "aguardando"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {aba === "pendencias" && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Cada pneu retirado do estoque em uma OS de troca gera uma entrada de carcaça a cadastrar.
              </p>
              {pendenciasAbertas.length === 0 && <p className="py-8 text-center text-muted-foreground">Nenhuma entrada pendente.</p>}
              {pendenciasAbertas.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card p-3">
                  <span className="text-sm">
                    <strong>{p.os_num}</strong> — placa {p.placa} — saiu o pneu Nº {pneus.find((x) => x.id === p.pneu_saida_id)?.numero ?? p.pneu_saida_id}
                  </span>
                  {(pode("pneus:criar") && pode("pneus:cadastrar")) && (
                    <Button size="sm" onClick={() => abrirEntrada(p)}><Plus className="mr-1 h-4 w-4" /> Cadastrar entrada</Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Cadastro / edição / entrada de carcaça */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{pendenciaEntrada ? `Entrada de pneu — ${pendenciaEntrada.os_num}` : editing ? "Editar pneu" : "Novo pneu"}</DialogTitle>
            <DialogDescription>O código do lançamento é gerado automaticamente.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Número de fogo *</Label>
              <Input
                value={form.numero}
                onChange={(e) => setForm({ ...form, numero: e.target.value })}
                disabled={!!editing}
                title={editing ? "O número do pneu não pode ser alterado depois de criado." : undefined}
              />
              {editing && <p className="text-[11px] text-muted-foreground">O número não pode ser alterado depois de criado.</p>}
            </div>
            <div className="space-y-2">
              <Label>Marca *</Label>
              <Input
                value={form.marca}
                onChange={(e) => setForm({ ...form, marca: e.target.value })}
                readOnly={!!editing && !podeMarca}
                disabled={!!editing && !podeMarca}
                title={editing && !podeMarca ? "Seu usuário não tem permissão para alterar a marca." : undefined}
              />
              {editing && !podeMarca && <p className="text-[11px] text-muted-foreground">Seu usuário não tem permissão para alterar a marca.</p>}
            </div>
            <div className="space-y-2">
              <Label>Modelo</Label>
              <Select value={form.modelo} onValueChange={(v) => setForm({ ...form, modelo: v ?? "" })}>
                <SelectTrigger><SelectValue placeholder="Selecione o modelo" /></SelectTrigger>
                <SelectContent>
                  {[...MODELOS_PNEU, ...(form.modelo && !MODELOS_PNEU.includes(form.modelo as (typeof MODELOS_PNEU)[number]) ? [form.modelo] : [])].map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Medida</Label>
              <Input value={form.medida} onChange={(e) => setForm({ ...form, medida: e.target.value })} placeholder="295/80 R22.5" />
            </div>
            <div className="space-y-2">
              <Label>DOT (semana+ano, ex.: 2523) *</Label>
              <Input value={form.dot} maxLength={4} onChange={(e) => setForm({ ...form, dot: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Número de série</Label>
              <Input value={form.numero_serie} maxLength={50} onChange={(e) => setForm({ ...form, numero_serie: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Condição *</Label>
              <Select value={form.condicao} onValueChange={(v) => setForm({ ...form, condicao: v ?? "novo" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CONDICOES.map((c) => <SelectItem key={c.valor} value={c.valor}>{c.rotulo}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>% de borracha *</Label>
              <Input type="number" min="0" max="100" step="1" value={form.pct_borracha} onChange={(e) => setForm({ ...form, pct_borracha: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Reforma</Label>
              <Select value={form.reformas || "0"} onValueChange={(v) => setForm({ ...form, reformas: !v || v === "0" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">-</SelectItem>
                  {[1, 2, 3, ...(Number(form.reformas) > 3 ? [Number(form.reformas)] : [])].map((n) => (
                    <SelectItem key={n} value={String(n)}>{n}ª reforma</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground">Pneu que ainda não foi reformado fica em "-". Para carcaça, escolha a condição Carcaça.</p>
            </div>
            <div className="space-y-2">
              <Label>Valor (R$) *</Label>
              <InputMoeda value={form.valor} onValueChange={(v) => setForm({ ...form, valor: v })} />
            </div>
            <div className="space-y-2">
              <Label>Data de entrada</Label>
              <Input type="date" value={form.data} onChange={(e) => setForm({ ...form, data: e.target.value })} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Observação</Label>
              <Input value={form.observacao} onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : "Salvar"}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Inutilização */}
      <Dialog open={!!inutilizando} onOpenChange={(aberto) => !aberto && setInutilizando(null)}>
        <DialogContent className="bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Saída por inutilização</DialogTitle>
            <DialogDescription>Pneu Nº {inutilizando?.numero} — {inutilizando?.marca}. Esta ação não pode ser desfeita.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Motivo</Label>
            <Input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: corte lateral irrecuperável" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setInutilizando(null)}>Cancelar</Button>
            <Button className="bg-red-600 text-white hover:bg-red-700" onClick={confirmarInutilizacao}>Inutilizar</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Romaneio de saída */}
      <Dialog open={romaneioOpen} onOpenChange={setRomaneioOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Saída para reformadora</DialogTitle>
            <DialogDescription>
              Cria o romaneio para impressão e uma pendência de retorno. Os pneus continuam no estoque até o retorno.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2 sm:col-span-3">
              <Label>Reformadora *</Label>
              <Input value={romaneioForm.reformadora} onChange={(e) => setRomaneioForm({ ...romaneioForm, reformadora: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Data de saída</Label>
              <Input type="date" value={romaneioForm.data_saida} onChange={(e) => setRomaneioForm({ ...romaneioForm, data_saida: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Previsão de retorno</Label>
              <Input type="date" value={romaneioForm.previsao_retorno} onChange={(e) => setRomaneioForm({ ...romaneioForm, previsao_retorno: e.target.value })} />
            </div>
            <div className="space-y-2 sm:col-span-3">
              <Label>Observações</Label>
              <Input value={romaneioForm.observacoes} onChange={(e) => setRomaneioForm({ ...romaneioForm, observacoes: e.target.value })} />
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto rounded-md border border-border">
            {elegiveis.length === 0 && <p className="p-4 text-sm text-muted-foreground">Nenhum pneu disponível em estoque.</p>}
            {elegiveis.map((p) => (
              <label key={p.id} className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 text-sm last:border-b-0 hover:bg-muted/40">
                <input
                  type="checkbox"
                  checked={selecionados.includes(p.id)}
                  onChange={(e) => setSelecionados((atual) => e.target.checked ? [...atual, p.id] : atual.filter((x) => x !== p.id))}
                />
                <span className="flex-1">Nº {p.numero} — {p.marca} {p.modelo} {p.medida}</span>
                <span className="text-xs capitalize text-muted-foreground">{p.condicao}{p.pct_borracha != null ? ` · ${p.pct_borracha}%` : ""}</span>
              </label>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{selecionados.length} pneu(s) selecionado(s)</span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setRomaneioOpen(false)}>Cancelar</Button>
              <Button onClick={criarRomaneio}>Criar e imprimir</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Retorno do romaneio */}
      <Dialog open={!!retornando} onOpenChange={(aberto) => !aberto && setRetornando(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-3xl">
          {retornando && (
            <>
              <DialogHeader>
                <DialogTitle>Retorno do romaneio {retornando.numero}</DialogTitle>
                <DialogDescription>
                  Informe, para cada pneu que voltou, se foi reformado ou recusado, o tipo (liso, borrachudo ou misto), a % de borracha e qual reforma foi esta (1ª, 2ª ou 3ª). O tipo atualiza o cadastro do pneu. Pode lançar parcialmente.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                {retornando.itens.filter((i) => !i.resultado).map((i) => {
                  const atual = retorno[i.id] ?? { resultado: "", pct_borracha: "", valor_reforma: "", reformas: "", modelo: "" };
                  const atualizar = (parcial: Partial<RetornoItem>) => setRetorno((r) => ({ ...r, [i.id]: { ...atual, ...parcial } }));
                  return (
                    <div key={i.id} className="grid items-center gap-2 rounded-md border border-border p-2 sm:grid-cols-[1.4fr_1fr_1fr_0.8fr_0.9fr_0.9fr]">
                      <span className="text-sm">Nº {i.pneu?.numero} — {i.pneu?.marca} {i.pneu?.medida}</span>
                      <Select
                        value={atual.resultado}
                        onValueChange={(v) => {
                          const resultado = (v ?? "") as RetornoItem["resultado"];
                          // Sugere a próxima reforma (as anteriores + esta); dá para corrigir.
                          atualizar({ resultado, reformas: resultado === "reformado" && atual.reformas === "" ? String((i.pneu?.reformas ?? 0) + 1) : atual.reformas });
                        }}
                      >
                        <SelectTrigger><SelectValue placeholder="Resultado" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="reformado">Reformado</SelectItem>
                          <SelectItem value="recusado">Recusado</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={atual.modelo} disabled={atual.resultado !== "reformado"} onValueChange={(v) => atualizar({ modelo: v ?? "" })}>
                        <SelectTrigger title="Tipo do pneu após a reforma"><SelectValue placeholder="Tipo" /></SelectTrigger>
                        <SelectContent>
                          {MODELOS_PNEU.map((m) => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input type="number" min="0" max="100" placeholder="% borracha" value={atual.pct_borracha} onChange={(e) => atualizar({ pct_borracha: e.target.value })} />
                      <InputMoeda placeholder="Valor (R$)" value={atual.valor_reforma} onValueChange={(v) => atualizar({ valor_reforma: v })} />
                      <Select value={atual.reformas} disabled={atual.resultado !== "reformado"} onValueChange={(v) => atualizar({ reformas: v ?? "" })}>
                        <SelectTrigger title="Quantas reformas o pneu já passou, contando esta"><SelectValue placeholder="Reforma" /></SelectTrigger>
                        <SelectContent>
                          {[1, 2, 3, ...(Number(atual.reformas) > 3 ? [Number(atual.reformas)] : [])].map((n) => (
                            <SelectItem key={n} value={String(n)}>{n}ª reforma</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setRetornando(null)}>Cancelar</Button>
                <Button onClick={salvarRetorno}>Salvar retorno</Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
