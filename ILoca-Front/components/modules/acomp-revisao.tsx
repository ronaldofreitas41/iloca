"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Gauge,
  Menu,
  Pencil,
  Phone,
  Plus,
  Search,
  TimerReset,
  Trash2,
  X,
} from "lucide-react";

import { Sidebar } from "@/components/layout/sidebar";
import { PlanoManutencao, itensAVencer } from "@/components/modules/plano-manutencao";
import { useFuncoesDoPlano, usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { deleteRegistro, formatarTelefone, mensagemErro, avisoAtencao, avisoErro } from "@/lib/utils";
import { PlacaInput } from "@/components/ui/placa-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SortableListControls, useSortableData } from "@/components/ui/sortable-table";
import type { RevisaoForm, EquipamentoRevisao, ManutencaoRevisao, Revisao } from "@/lib/types";
import { BarraSelecaoLote, CaixaSelecao, SelecionarTodos, useSelecaoLote } from "@/components/ui/selecao-lote";

/** Data de hoje no fuso do usuário (toISOString usaria UTC e viraria "amanhã" à noite). */
function hojeLocal() {
  const agora = new Date();
  return new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

const formularioInicial: RevisaoForm = {
  equipamentoId: "",
  placaManual: "",
  dataContato: hojeLocal(),
  contato: "",
  telefone: "",
  telefone2: "",
  responsavel: "",
  telefoneResp: "",
  ultimaRevisaoKm: "",
  ultimaRevisaoHr: "",
  intervaloKm: "",
  intervaloHr: "",
  kmAtual: "",
  hrAtual: "",
  observacoes: "",
};

/** Item do plano de manutenção, já calculado pelo servidor. */
type ItemPlano = {
  equipamentoId: number;
  nome: string;
  faltaKm?: number | null;
  faltaHr?: number | null;
  ultimaKm?: number | null;
  ultimaHr?: number | null;
  intervaloKm?: number | null;
  intervaloHr?: number | null;
  vencido: boolean;
  adiado?: boolean;
};

/** Veículo da frota que ainda não tem acompanhamento gravado: o registro nasce na primeira leitura salva. */
const semRegistro = (revisao: Revisao) => String(revisao.id).startsWith("frota-");

const menorFalta = (valores: (number | null | undefined)[]) => {
  const informados = valores.filter((v): v is number => v != null);
  return informados.length ? Math.min(...informados) : null;
};

const vendido = (e?: EquipamentoRevisao) => String((e as { status?: string } | undefined)?.status ?? "").toLowerCase() === "vendido";

function numero(valor?: string | number | null) {
  const resultado = Number(valor);
  return Number.isFinite(resultado) ? resultado : 0;
}

function formatarNumero(valor: number) {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
    valor,
  );
}

function lerObservacoes(
  valor?: string | null,
): Partial<RevisaoForm> & { ultimaOs?: string; origem?: string } {
  if (!valor) return {};

  try {
    const dados = JSON.parse(valor);
    return typeof dados === "object" && dados ? dados : { observacoes: valor };
  } catch {
    return { observacoes: valor };
  }
}

/**
 * Dados do acompanhamento com a origem resolvida. Registros anteriores ao campo "origem" (sem ele),
 * ligados a um veículo cadastrado e sem placa digitada, são da frota: não podem ser excluídos.
 */
function lerRevisao(revisao?: { observacoes?: string | null; equipamento_id?: string | number | null } | null) {
  const dados = lerObservacoes(revisao?.observacoes);
  const temVeiculo = revisao?.equipamento_id != null && String(revisao.equipamento_id) !== "";
  if (!dados.origem && temVeiculo && !String(dados.placaManual || "").trim()) return { ...dados, origem: "frota" };
  return dados;
}

/** Data de realização há mais de um mês em relação a hoje. */
function realizacaoAntiga(data?: string | null) {
  const iso = data?.slice(0, 10);
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const limite = new Date();
  limite.setMonth(limite.getMonth() - 1);
  limite.setHours(0, 0, 0, 0);
  return new Date(`${iso}T00:00:00`) < limite;
}

function nomeEquipamento(equipamento?: EquipamentoRevisao, placaManual?: string) {
  if (!equipamento) return placaManual || "Equipamento não identificado";
  return [
    equipamento.placa,
    equipamento.tipo,
    equipamento.marca,
    equipamento.modelo,
  ]
    .filter(Boolean)
    .join(" - ");
}

function calcularSituacao(form: RevisaoForm) {
  const kmLimite = numero(form.ultimaRevisaoKm) + numero(form.intervaloKm);
  const hrLimite = numero(form.ultimaRevisaoHr) + numero(form.intervaloHr);
  const kmInformado = numero(form.kmAtual);
  const hrInformado = numero(form.hrAtual);
  const kmUsado = Boolean(form.kmAtual && form.intervaloKm);
  const hrUsado = Boolean(form.hrAtual && form.intervaloHr);
  const vencida =
    (kmUsado && kmInformado >= kmLimite) ||
    (hrUsado && hrInformado >= hrLimite);

  return {
    kmLimite,
    hrLimite,
    faltaKm: kmUsado ? kmLimite - kmInformado : null,
    faltaHr: hrUsado ? hrLimite - hrInformado : null,
    vencida,
  };
}

export default function AcompRevisaoPage() {
  const [equipamentos, setEquipamentos] = useState<EquipamentoRevisao[]>([]);
  /** A frota carregou: só então um acompanhamento sem veículo significa veículo excluído. */
  const [frotaCarregada, setFrotaCarregada] = useState(false);
  const [manutencoes, setManutencoes] = useState<ManutencaoRevisao[]>([]);
  const [revisoes, setRevisoes] = useState<Revisao[]>([]);
  const [form, setForm] = useState<RevisaoForm>(formularioInicial);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Revisao | null>(null);
  const [busca, setBusca] = useState("");
  const [aba, setAba] = useState<"frota" | "terceiro">("frota");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [plano, setPlano] = useState<ItemPlano[]>([]);
  const [planoDe, setPlanoDe] = useState<{ id: string | number; nome: string; km?: number | string | null; hr?: number | string | null } | null>(null);
  const [podeVerPlano, setPodeVerPlano] = useState(false);
  const temFuncao = useFuncoesDoPlano();
  const temFrota = temFuncao("revisao_frota");
  const temTerceiro = temFuncao("revisao_terceiros");

  // abre na aba que o plano da empresa inclui
  useEffect(() => {
    if (!temFrota && temTerceiro) setAba("terceiro");
  }, [temFrota, temTerceiro]);

  useEffect(() => {
    setPodeVerPlano(usuarioPode(usuarioLogado(), "manutencao:ver"));
  }, []);

  // sem acesso à manutenção a lista segue sem a situação do plano
  const carregarPlano = useCallback(async () => {
    try {
      const resposta = await fetch("/api/plano-manutencao");
      const itens = resposta.ok ? await resposta.json() : [];
      setPlano(Array.isArray(itens) ? itens : []);
    } catch {
      setPlano([]);
    }
  }, []);

  useEffect(() => {
    carregarPlano();
  }, [carregarPlano]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const [equipamentosResponse, manutencoesResponse, revisoesResponse] =
        await Promise.all([
          fetch("/api/equipamentos"),
          fetch("/api/manutencoes"),
          fetch("/api/revisoes"),
        ]);
      const [equipamentosPayload, manutencoesPayload, revisoesPayload] =
        await Promise.all([
          equipamentosResponse.json(),
          manutencoesResponse.json(),
          revisoesResponse.json(),
        ]);

      setEquipamentos(equipamentosPayload.data || []);
      setFrotaCarregada(equipamentosResponse.ok && Array.isArray(equipamentosPayload.data));
      setManutencoes(manutencoesPayload.data || []);
      setRevisoes(revisoesPayload.data || []);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function alterar(campo: keyof RevisaoForm, valor: string) {
    setForm((atual) => ({ ...atual, [campo]: valor }));
  }

  /**
   * Informar o KM ou horímetro atual significa que houve contato hoje: a data é preenchida sozinha.
   * Se a leitura voltar ao que estava salvo, a data salva também volta.
   */
  function alterarLeitura(campo: "kmAtual" | "hrAtual", valor: string) {
    const salvo = editing ? lerRevisao(editing) : {};
    setForm((atual) => {
      const novo = { ...atual, [campo]: valor };
      const informou = (["kmAtual", "hrAtual"] as const).some(
        (leitura) => novo[leitura] !== "" && novo[leitura] !== String(salvo[leitura] || ""),
      );
      const dataAnterior = editing?.data_realizacao?.slice(0, 10) || hojeLocal();
      return { ...novo, dataContato: informou ? hojeLocal() : dataAnterior };
    });
  }

  /** Última OS de Plano de Manutenção do veículo (gravada com o tipo PREVENTIVA). */
  function ultimaOsDePlano(equipamentoId: string) {
    return manutencoes
      .filter(
        (item) =>
          String(item.eqId) === equipamentoId &&
          (item.tipo || "").toLowerCase().includes("preventiva"),
      )
      .sort((a, b) => String(b.en || "").localeCompare(String(a.en || "")))[0];
  }

  function preencherEquipamento(id: string) {
    setForm((atual) => ({ ...atual, equipamentoId: id, placaManual: "" }));
    const ultima = ultimaOsDePlano(id);
    const registro = revisoes.find(
      (item) => String(item.equipamento_id) === id,
    );
    const dados = lerRevisao(registro);

    if (ultima && !registro) {
      setForm((atual) => ({
        ...atual,
        equipamentoId: id,
        placaManual: "",
        ultimaRevisaoKm: String(ultima.km || ""),
        ultimaRevisaoHr: String(ultima.hr || ""),
        observacoes: `Última OS de plano: ${ultima.osNum || "não informada"}`,
      }));
    }

    if (registro) {
      setForm((atual) => ({
        ...atual,
        equipamentoId: id,
        placaManual: "",
        dataContato:
          registro.data_realizacao?.slice(0, 10) || atual.dataContato,
        ultimaRevisaoKm: String(registro.km_atual || ""),
        ultimaRevisaoHr: String(registro.horas_atual || ""),
        intervaloKm: String(dados.intervaloKm || ""),
        intervaloHr: String(dados.intervaloHr || ""),
        kmAtual: String(dados.kmAtual || ""),
        hrAtual: String(dados.hrAtual || ""),
        contato: dados.contato || "",
        telefone: formatarTelefone(String(dados.telefone || "")),
        telefone2: formatarTelefone(String(dados.telefone2 || "")),
        responsavel: dados.responsavel || "",
        telefoneResp: formatarTelefone(String(dados.telefoneResp || "")),
        observacoes: dados.observacoes || "",
      }));
    }
  }

  function abrirNovo() {
    setEditing(null);
    setForm({
      ...formularioInicial,
      dataContato: hojeLocal(),
    });
    setDialogOpen(true);
  }

  function abrirEdicao(revisao: Revisao) {
    setEditing(revisao);
    const dados = lerRevisao(revisao);
    setForm({
      ...formularioInicial,
      equipamentoId: String(revisao.equipamento_id || ""),
      placaManual: dados.placaManual || "",
      dataContato:
        revisao.data_realizacao?.slice(0, 10) || formularioInicial.dataContato,
      ultimaRevisaoKm: String(revisao.km_atual || ""),
      ultimaRevisaoHr: String(revisao.horas_atual || ""),
      intervaloKm: String(dados.intervaloKm || ""),
      intervaloHr: String(dados.intervaloHr || ""),
      kmAtual: String(dados.kmAtual || ""),
      hrAtual: String(dados.hrAtual || ""),
      contato: dados.contato || "",
      telefone: formatarTelefone(String(dados.telefone || "")),
      telefone2: formatarTelefone(String(dados.telefone2 || "")),
      responsavel: dados.responsavel || "",
      telefoneResp: formatarTelefone(String(dados.telefoneResp || "")),
      observacoes: dados.observacoes || "",
    });
    setDialogOpen(true);
  }

  /** Acompanhamento da frota é gerado pela OS de Plano de Manutenção: só leituras e contatos são editáveis. */
  const editandoFrota = editing ? lerRevisao(editing).origem === "frota" : false;

  async function salvar() {
    if (salvando) return;
    // sem equipamento nem ID digitado o alerta de revisão não teria como ser identificado
    if (!form.equipamentoId && !form.placaManual.trim()) {
      avisoAtencao("Selecione a placa ou digite o ID/placa do equipamento.");
      return;
    }
    setSalvando(true);
    const calculo = calcularSituacao(form);
    const dadosAnteriores = editing ? lerRevisao(editing) : {};
    const dados = {
      ...dadosAnteriores,
      origem: editandoFrota ? "frota" : "terceiro",
      ultimaOs: form.equipamentoId
        ? ultimaOsDePlano(form.equipamentoId)?.osNum || ""
        : "",
      placaManual: form.equipamentoId ? "" : form.placaManual.trim(),
      intervaloKm: form.intervaloKm,
      intervaloHr: form.intervaloHr,
      kmAtual: form.kmAtual,
      hrAtual: form.hrAtual,
      contato: form.contato,
      telefone: form.telefone,
      telefone2: form.telefone2,
      responsavel: form.responsavel,
      telefoneResp: form.telefoneResp,
      observacoes: form.observacoes,
    };
    const payload = {
      equipamento_id: form.equipamentoId || null,
      tipo: "Acompanhamento de revisão",
      km_atual: form.ultimaRevisaoKm || null,
      km_proxima: calculo.kmLimite || null,
      horas_atual: form.ultimaRevisaoHr || null,
      horas_proxima: calculo.hrLimite || null,
      data_realizacao: form.dataContato || null,
      status: calculo.vencida ? "vencida" : "em_dia",
      observacoes: JSON.stringify(dados),
    };

    try {
      const response = await fetch(
        editing && !semRegistro(editing) ? `/api/revisoes/${editing.id}` : "/api/revisoes",
        {
          method: editing && !semRegistro(editing) ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok)
        throw new Error("Não foi possível salvar o acompanhamento.");
      await Promise.all([carregar(), carregarPlano()]);
      setDialogOpen(false);
    } catch (error) {
      console.error(error);
      avisoErro("Erro ao salvar o acompanhamento de revisão.");
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(revisao: Revisao) {
    if (excluindoId || lerRevisao(revisao).origem === "frota") return;
    if (!confirm("Excluir este acompanhamento de revisão?")) return;
    setExcluindoId(String(revisao.id));
    try {
      if (!(await deleteRegistro(`/api/revisoes/${revisao.id}`))) return;
      setRevisoes((atual) => atual.filter((item) => String(item.id) !== String(revisao.id)));
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível excluir o acompanhamento."));
    } finally {
      setExcluindoId(null);
    }
  }

  const registros = useMemo(() => {
    const comAcompanhamento = new Set(
      revisoes
        .filter((r) => lerRevisao(r).origem === "frota")
        .map((r) => String(r.equipamento_id)),
    );
    // todo veículo cadastrado na Frota aparece no acompanhamento, mesmo antes da primeira OS de plano
    const novos: Revisao[] = equipamentos
      .filter((e) => !comAcompanhamento.has(String(e.id)) && !vendido(e))
      .map((e) => ({ id: `frota-${e.id}`, equipamento_id: e.id, observacoes: JSON.stringify({ origem: "frota" }) }));
    return [...revisoes, ...novos]
      .map((revisao) => {
        const equipamento = equipamentos.find(
          (item) => String(item.id) === String(revisao.equipamento_id),
        );
        const dados = lerRevisao(revisao);
        // vale a maior leitura entre o acompanhamento e o cadastro da frota
        const kmAtual = Math.max(numero(dados.kmAtual), numero(equipamento?.km_atual));
        const hrAtual = Math.max(numero(dados.hrAtual), numero(equipamento?.horimetro));
        // com plano cadastrado, a situação vem dos itens dele (a mesma conta dos alertas)
        const itens = dados.origem === "frota"
          ? plano.filter((i) => String(i.equipamentoId) === String(revisao.equipamento_id))
          : [];
        const ativos = itens.filter((i) => !i.adiado);
        let faltaKm =
          revisao.km_proxima == null || !kmAtual
            ? null
            : numero(revisao.km_proxima) - kmAtual;
        let faltaHr =
          revisao.horas_proxima == null || !hrAtual
            ? null
            : numero(revisao.horas_proxima) - hrAtual;
        let vencida =
          (faltaKm !== null && faltaKm <= 0) ||
          (faltaHr !== null && faltaHr <= 0) ||
          revisao.status === "vencida";
        if (itens.length) {
          faltaKm = menorFalta(ativos.map((i) => i.faltaKm));
          faltaHr = menorFalta(ativos.map((i) => i.faltaHr));
          vencida = ativos.some((i) => i.vencido);
        }
        const semPlano = dados.origem === "frota" && semRegistro(revisao) && !itens.length;
        const aRealizar = itens.filter((i) => i.vencido).map((i) => i.nome);
        return { revisao, equipamento, dados, faltaKm, faltaHr, vencida, semPlano, aRealizar };
      })
      // o acompanhamento da frota sai do painel só com a venda ou a exclusão do veículo
      .filter(({ equipamento }) => !vendido(equipamento))
      .filter(({ equipamento, dados }) => dados.origem !== "frota" || equipamento || !frotaCarregada)
      .filter(({ dados }) => (dados.origem === "frota" ? "frota" : "terceiro") === aba)
      .filter(
        ({ equipamento, dados }) =>
          nomeEquipamento(equipamento, dados.placaManual)
            .toLowerCase()
            .includes(busca.toLowerCase()) ||
          String(dados.contato || "")
            .toLowerCase()
            .includes(busca.toLowerCase()),
      );
  }, [revisoes, equipamentos, frotaCarregada, plano, busca, aba]);
  const {
    sortedItems: registrosOrdenados,
    sortKey,
    sortDirection,
    toggleSort,
  } = useSortableData(registros);
  const idsGravados = registrosOrdenados.filter((r) => !semRegistro(r.revisao)).map((r) => String(r.revisao.id));
  const selecao = useSelecaoLote(idsGravados);

  const vencidas = registros.filter((item) => item.vencida).length;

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
              className="absolute left-[calc(100%+12px)] top-4 rounded-lg bg-card p-2"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div
        className={`min-h-screen transition-[padding-left] duration-300 ${sidebarCollapsed ? "md:pl-18" : "md:pl-65"}`}
      >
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
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Controle de frota
              </p>
              <h1 className="text-lg font-bold sm:text-2xl">Acomp. Revisão</h1>
            </div>
          </div>
          {aba === "terceiro" && (
            <Button onClick={abrirNovo}>
              <Plus className="mr-2 h-4 w-4" />
              Novo acompanhamento
            </Button>
          )}
        </header>

        <main className="mx-auto w-full max-w-375 space-y-6 p-4 sm:p-6 lg:p-9">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ["frota", "Acomp. Frota"],
                ["terceiro", "Acomp. Terceiro"],
              ] as const
            ).filter(([valor]) => (valor === "frota" ? temFrota : temTerceiro)).map(([valor, rotulo]) => (
              <Button
                key={valor}
                type="button"
                variant={aba === valor ? "default" : "outline"}
                onClick={() => setAba(valor)}
              >
                {rotulo}
              </Button>
            ))}
            <p className="text-sm text-muted-foreground">
              {aba === "frota"
                ? "Todo veículo da Frota aparece aqui. Inclua o plano de manutenção e informe KM/horímetro atuais, motorista e responsável."
                : "Veículos de terceiros: lançamento manual, com última revisão e intervalo informados por você."}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Acompanhamentos
                  </p>
                  <p className="mt-1 text-2xl font-bold">{registros.length}</p>
                </div>
                <TimerReset className="h-6 w-6 text-primary" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Revisões vencidas
                  </p>
                  <p className="mt-1 text-2xl font-bold text-destructive">
                    {vencidas}
                  </p>
                </div>
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Regra de alerta
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    KM ou horímetro, o primeiro
                  </p>
                </div>
                <Gauge className="h-6 w-6 text-amber-600" />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="flex flex-col gap-4 pt-6 md:flex-row md:items-center md:justify-between">
              <div className="relative w-full md:max-w-xl">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  placeholder="Buscar por placa ou contato..."
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2 md:items-end">
                <p className="text-sm text-muted-foreground">
                  Frota: a próxima revisão vem do Plano de Manutenção do veículo
                  (base no maior KM/horímetro lançado em OS de Plano de Manutenção).
                </p>
                <SortableListControls
                  options={[
                    {
                      label: "Equipamento",
                      key: "equipamento",
                      getValue: (item) =>
                        nomeEquipamento(item.equipamento, item.dados.placaManual),
                    },
                    {
                      label: "Status",
                      key: "status",
                      getValue: (item) => (item.vencida ? "Vencida" : "Em dia"),
                    },
                    {
                      label: "Data de contato",
                      key: "data",
                      getValue: (item) => item.revisao.data_realizacao,
                    },
                    { label: "Falta de KM", key: "km", getValue: (item) => item.faltaKm },
                    { label: "Falta de horímetro", key: "horimetro", getValue: (item) => item.faltaHr },
                  ]}
                  sortKey={sortKey}
                  direction={sortDirection}
                  onSort={toggleSort}
                />
              </div>
            </CardContent>
          </Card>

          {carregando ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Carregando acompanhamentos...
              </CardContent>
            </Card>
          ) : registros.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                Nenhum acompanhamento lançado.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
            <BarraSelecaoLote selecao={selecao} modulo="acomp_revisao" nome="acompanhamento" urlDe={(id) => `/api/revisoes/${id}`} aoConcluir={() => carregar()} />
            <SelecionarTodos selecao={selecao} ids={idsGravados} />
            <div className="grid gap-4 xl:grid-cols-2">
              {registrosOrdenados.map(
                ({
                  revisao,
                  equipamento,
                  dados,
                  faltaKm,
                  faltaHr,
                  vencida,
                  semPlano,
                  aRealizar,
                }) => (
                  <Card
                    key={String(revisao.id)}
                    className={vencida ? "border-destructive/40" : ""}
                  >
                    <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-border">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-base">
                          {!semRegistro(revisao) && (
                            <CaixaSelecao selecao={selecao} id={String(revisao.id)} rotulo={nomeEquipamento(equipamento, dados.placaManual)} />
                          )}
                          {nomeEquipamento(equipamento, dados.placaManual)}
                        </CardTitle>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Última OS de plano:{" "}
                          {dados.ultimaOs || "Não informada"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {dados.origem === "frota" && equipamento && podeVerPlano && (
                          <Button
                            type="button"
                            variant="outline"
                            title="Plano de manutenção deste veículo"
                            onClick={() => setPlanoDe({ id: equipamento.id, nome: equipamento.placa || "veículo", km: equipamento.km_atual, hr: equipamento.horimetro })}
                          >
                            Plano
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          title="Editar acompanhamento"
                          aria-label="Editar acompanhamento"
                          onClick={() => abrirEdicao(revisao)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {/* Frota nunca é excluída daqui: sai do painel só com a venda ou a exclusão do veículo. */}
                        {dados.origem !== "frota" && <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          title="Excluir acompanhamento"
                          aria-label="Excluir acompanhamento"
                          className="text-red-500 hover:bg-red-50 hover:text-red-600"
                          disabled={excluindoId !== null}
                          onClick={() => excluir(revisao)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4 pt-5">
                      <div
                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${vencida ? "bg-red-100  text-red-700" : realizacaoAntiga(revisao.data_realizacao) ? "bg-yellow-100 text-yellow-700" : "bg-emerald-100 text-emerald-700"}`}
                      >
                        {vencida ? (
                          <AlertTriangle className="h-4 w-4" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        {vencida
                          ? "REVISÃO VENCIDA"
                          : semPlano
                            ? "Incluir plano de manutenção"
                            : realizacaoAntiga(revisao.data_realizacao)
                            ? "Entrar em contato"
                            : "Em dia"}
                      </div>
                      {aRealizar.length > 0 && (
                        <p className="text-sm font-semibold text-destructive">Plano a realizar: {aRealizar.join(", ")}</p>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg bg-muted/50 p-3">
                          <p className="text-xs text-muted-foreground">
                            Falta de KM
                          </p>
                          <p
                            className={`mt-1 font-semibold ${faltaKm !== null && faltaKm <= 0 ? "text-destructive" : ""}`}
                          >
                            {faltaKm === null
                              ? "Não informado"
                              : faltaKm <= 0
                                ? `Venceu ${formatarNumero(Math.abs(faltaKm))} KM`
                                : `${formatarNumero(faltaKm)} KM`}
                          </p>
                        </div>
                        <div className="rounded-lg bg-muted/50 p-3">
                          <p className="text-xs text-muted-foreground">
                            Falta de horímetro
                          </p>
                          <p
                            className={`mt-1 font-semibold ${faltaHr !== null && faltaHr <= 0 ? "text-destructive" : ""}`}
                          >
                            {faltaHr === null
                              ? "Não informado"
                              : faltaHr <= 0
                                ? `Venceu ${formatarNumero(Math.abs(faltaHr))} H`
                                : `${formatarNumero(faltaHr)} H`}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          Data:{" "}
                          {revisao.data_realizacao
                            ? revisao.data_realizacao
                                .slice(0, 10)
                                .split("-")
                                .reverse()
                                .join("/")
                            : "-"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />
                          Motorista:{" "}
                          {dados.contato || "não informado"}
                          {dados.telefone ? ` · ${formatarTelefone(String(dados.telefone))}` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5" />
                          Responsável:{" "}
                          {dados.responsavel || "não informado"}
                          {dados.telefoneResp ? ` · ${formatarTelefone(String(dados.telefoneResp))}` : ""}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                ),
              )}
            </div>
            </div>
          )}
        </main>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {editing
                ? "Editar acompanhamento"
                : "Novo acompanhamento de revisão"}
            </DialogTitle>
            <DialogDescription>
              Informe a última revisão e a leitura recebida no contato. O
              sistema calcula o que falta e alerta quando o primeiro limite for
              ultrapassado.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Equipamento</Label>
              <PlacaInput
                id="placa-acompanhamento"
                disabled={editandoFrota}
                value={equipamentos.find((item) => String(item.id) === form.equipamentoId)?.placa || form.placaManual}
                options={equipamentos.map((item) => item.placa || "").filter(Boolean)}
                onValueChange={(placa) => {
                  const equipamento = equipamentos.find(
                    (item) => item.placa?.toUpperCase() === placa.trim().toUpperCase(),
                  );
                  if (equipamento) {
                    preencherEquipamento(String(equipamento.id));
                  } else {
                    setForm((atual) => ({
                      ...atual,
                      equipamentoId: "",
                      placaManual: placa,
                      ultimaRevisaoKm: atual.equipamentoId ? "" : atual.ultimaRevisaoKm,
                      ultimaRevisaoHr: atual.equipamentoId ? "" : atual.ultimaRevisaoHr,
                      intervaloKm: atual.equipamentoId ? "" : atual.intervaloKm,
                      intervaloHr: atual.equipamentoId ? "" : atual.intervaloHr,
                    }));
                  }
                }}
                placeholder="Selecione ou digite a placa"
              />
            </div>
            <div className="space-y-2">
              <Label>Data do contato</Label>
              <Input
                type="date"
                value={form.dataContato}
                onChange={(event) => alterar("dataContato", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Nome do motorista</Label>
              <Input
                value={form.contato}
                onChange={(event) => alterar("contato", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Telefone do motorista</Label>
              <Input
                type="tel"
                inputMode="numeric"
                placeholder="(00) 00000-0000"
                value={form.telefone}
                onChange={(event) => alterar("telefone", formatarTelefone(event.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label>Responsável</Label>
              <Input
                value={form.responsavel}
                onChange={(event) => alterar("responsavel", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Telefone do responsável</Label>
              <Input
                type="tel"
                inputMode="numeric"
                placeholder="(00) 00000-0000"
                value={form.telefoneResp}
                onChange={(event) => alterar("telefoneResp", formatarTelefone(event.target.value))}
              />
            </div>
            <div className="border-t border-border pt-4 sm:col-span-2">
              <p className="text-sm font-semibold">Última revisão do plano</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Pode ser lançada manualmente quando não houver registro
                anterior.
              </p>
            </div>
            <div className="space-y-2">
              <Label>KM da última revisão</Label>
              <Input
                type="number"
                min="0"
                disabled={editandoFrota}
                value={form.ultimaRevisaoKm}
                onChange={(event) =>
                  alterar("ultimaRevisaoKm", event.target.value)
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Horímetro da última revisão</Label>
              <Input
                type="number"
                min="0"
                disabled={editandoFrota}
                value={form.ultimaRevisaoHr}
                onChange={(event) =>
                  alterar("ultimaRevisaoHr", event.target.value)
                }
              />
            </div>
            <div className="border-t border-border pt-4 sm:col-span-2">
              <p className="text-sm font-semibold">Intervalo configurado</p>
              <p className="mt-1 text-xs text-muted-foreground">
                O vencimento será a última revisão + intervalo. O primeiro
                limite atingido gera o alerta. Na frota, o intervalo vem do
                Plano de Manutenção do veículo.
              </p>
            </div>
            <div className="space-y-2">
              <Label>Intervalo de KM</Label>
              <Input
                type="number"
                min="0"
                disabled={editandoFrota}
                value={form.intervaloKm}
                onChange={(event) => alterar("intervaloKm", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Intervalo de horímetro</Label>
              <Input
                type="number"
                min="0"
                disabled={editandoFrota}
                value={form.intervaloHr}
                onChange={(event) => alterar("intervaloHr", event.target.value)}
              />
            </div>
            <div className="border-t border-border pt-4 sm:col-span-2">
              <p className="text-sm font-semibold">
                Leitura informada no contato
              </p>
            </div>
            <div className="space-y-2">
              <Label>KM atual</Label>
              <Input
                type="number"
                min="0"
                value={form.kmAtual}
                onChange={(event) => alterarLeitura("kmAtual", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Horímetro atual</Label>
              <Input
                type="number"
                min="0"
                value={form.hrAtual}
                onChange={(event) => alterarLeitura("hrAtual", event.target.value)}
              />
            </div>
            {(() => {
              // frota com plano: com a leitura digitada, o sistema já diz quais itens do plano serão realizados
              if (!form.equipamentoId) return null;
              const doVeiculo = plano.filter((i) => String(i.equipamentoId) === String(form.equipamentoId));
              if (!doVeiculo.length) return null;
              const aRealizar = itensAVencer(doVeiculo, form.kmAtual, form.hrAtual).filter((i) => !i.adiado);
              return (
                <div className={`rounded-lg border p-3 text-sm sm:col-span-2 ${aRealizar.length ? "border-red-300 bg-red-50 text-red-800" : "border-border text-muted-foreground"}`}>
                  {aRealizar.length
                    ? <><strong>Plano a realizar com esta leitura:</strong> {aRealizar.map((i) => i.nome).join(", ")}</>
                    : "Nenhum item do plano vence com esta leitura."}
                </div>
              );
            })()}
            <div className="rounded-lg border border-border bg-muted/40 p-4 sm:col-span-2">
              <p className="mb-2 text-sm font-semibold">Resultado do cálculo</p>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <span>
                  Próximo KM:{" "}
                  <strong>
                    {form.intervaloKm
                      ? formatarNumero(calcularSituacao(form).kmLimite)
                      : "-"}
                  </strong>
                </span>
                <span>
                  Próximo horímetro:{" "}
                  <strong>
                    {form.intervaloHr
                      ? formatarNumero(calcularSituacao(form).hrLimite)
                      : "-"}
                  </strong>
                </span>
                <span>
                  Falta de KM:{" "}
                  <strong>
                    {calcularSituacao(form).faltaKm === null
                      ? "-"
                      : formatarNumero(calcularSituacao(form).faltaKm ?? 0)}
                  </strong>
                </span>
                <span>
                  Falta de horímetro:{" "}
                  <strong>
                    {calcularSituacao(form).faltaHr === null
                      ? "-"
                      : formatarNumero(calcularSituacao(form).faltaHr ?? 0)}
                  </strong>
                </span>
              </div>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Observações</Label>
              <Input
                value={form.observacoes}
                onChange={(event) => alterar("observacoes", event.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={salvar}
              disabled={salvando}
            >
              {salvando ? "Salvando..." : "Salvar acompanhamento"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PlanoManutencao
        veiculo={planoDe}
        onFechar={() => {
          setPlanoDe(null);
          carregarPlano();
        }}
      />
    </div>
  );
}
