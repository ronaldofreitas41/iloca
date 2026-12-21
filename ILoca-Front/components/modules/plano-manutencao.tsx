"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { avisoAtencao, avisoErro, avisoSucesso, chamarApi, dataCurta, deleteRegistro, mensagemErro } from "@/lib/utils";
import { BarraSelecaoLote, CaixaSelecao, SelecionarTodos, useSelecaoLote } from "@/components/ui/selecao-lote";

type Item = {
  id: number;
  nome: string;
  intervaloKm?: number | null;
  intervaloHr?: number | null;
  baseKm?: number | null;
  baseHr?: number | null;
  ultimaKm?: number | null;
  ultimaHr?: number | null;
  ultimaData?: string | null;
  ultimaOs?: string | null;
  faltaKm?: number | null;
  faltaHr?: number | null;
  vencido: boolean;
  adiado?: boolean;
  adiadoAte?: string | null;
  adiadoPor?: string | null;
  adiavel?: boolean;
};
type Execucao = { itemId: number; nome: string; osId: string; osNum?: string | null; data: string; km?: number | null; hr?: number | null; usuario?: string | null };
type Veiculo = { id: string | number; nome: string; km?: number | string | null; hr?: number | string | null };

/** Sugestões de nome; todo item do plano funciona igual (nenhum é obrigatório ou especial). */
const SUGESTOES = ["Revisão geral", "Óleo do motor", "Óleo da transmissão", "Óleo do diferencial", "Óleo hidráulico", "Filtros", "Correias"];
const numero = (v?: number | null) => (v == null ? "-" : v.toLocaleString("pt-BR"));
const buscar = <T,>(url: string) => chamarApi<T>(url, "GET", undefined, { semBarra: true });

function situacao(falta: number | null | undefined, unidade: string) {
  if (falta == null) return null;
  return falta <= 0 ? `passou ${numero(Math.abs(falta))} ${unidade}` : `faltam ${numero(falta)} ${unidade}`;
}

/** Cadastro dos itens do plano de um veículo, com a situação de cada um e o histórico das OS. */
export function PlanoManutencao({ veiculo, onFechar }: { veiculo: Veiculo | null; onFechar: () => void }) {
  const [itens, setItens] = useState<Item[]>([]);
  const [historico, setHistorico] = useState<Execucao[]>([]);
  const [editando, setEditando] = useState<number | null>(null);
  const [form, setForm] = useState({ nome: "", intervaloKm: "", intervaloHr: "", baseKm: "", baseHr: "" });
  const [salvando, setSalvando] = useState(false);

  // a base inicial é sempre o KM/horímetro do cadastro da frota (sem campo na tela)
  const limpar = useCallback(() => {
    setEditando(null);
    setForm({ nome: "", intervaloKm: "", intervaloHr: "", baseKm: String(veiculo?.km ?? ""), baseHr: String(veiculo?.hr ?? "") });
  }, [veiculo]);

  const carregar = useCallback(async () => {
    if (!veiculo) return;
    try {
      const [lista, feitas] = await Promise.all([
        buscar<Item[]>(`/api/plano-manutencao?equipamentoId=${veiculo.id}`),
        buscar<Execucao[]>(`/api/plano-manutencao/historico?equipamentoId=${veiculo.id}`),
      ]);
      // resposta vazia pode chegar sem corpo de lista
      setItens(Array.isArray(lista) ? lista : []);
      setHistorico(Array.isArray(feitas) ? feitas : []);
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível carregar o plano."));
    }
  }, [veiculo]);

  useEffect(() => {
    setItens([]);
    setHistorico([]);
    limpar();
    carregar();
  }, [carregar, limpar]);

  const usuario = veiculo ? usuarioLogado() : null;
  const podeEditar = usuarioPode(usuario, "manutencao:editar");
  const podeExcluir = usuarioPode(usuario, "manutencao:excluir");
  const podeAdiar = usuarioPode(usuario, "manutencao:adiar_plano");
  const selecao = useSelecaoLote(itens.map((i) => i.id));

  async function adiar(item: Item) {
    const resposta = window.prompt(`Adiar o aviso de "${item.nome}" por quantos dias? (1 a 30)`, "30");
    if (resposta === null) return;
    const dias = Number(resposta);
    if (!Number.isInteger(dias) || dias < 1 || dias > 30) return avisoAtencao("Informe de 1 a 30 dias.");
    try {
      await chamarApi(`/api/plano-manutencao/${item.id}/adiar`, "POST", { dias });
      avisoSucesso(`Aviso adiado por ${dias} dia(s). Ele volta depois desse prazo.`);
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível adiar o aviso."));
    }
  }

  async function salvar() {
    setSalvando(true);
    try {
      await chamarApi(editando ? `/api/plano-manutencao/${editando}` : "/api/plano-manutencao", editando ? "PUT" : "POST", {
        ...form,
        equipamentoId: veiculo?.id,
      });
      limpar();
      await carregar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível salvar o item."));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir(item: Item) {
    if (!confirm(`Excluir "${item.nome}" do plano? O histórico deste item também sai.`)) return;
    if (await deleteRegistro(`/api/plano-manutencao/${item.id}`)) await carregar();
  }

  const campo = (chave: keyof typeof form, rotulo: string) => (
    <div className="space-y-1">
      <Label htmlFor={`plano-${chave}`}>{rotulo}</Label>
      <Input id={`plano-${chave}`} type="number" min="0" value={form[chave]} onChange={(e) => setForm({ ...form, [chave]: e.target.value })} />
    </div>
  );

  return (
    <Dialog open={Boolean(veiculo)} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Plano de manutenção — {veiculo?.nome}</DialogTitle>
          <DialogDescription>
            A contagem começa no KM/horímetro da Frota. Cada item recomeça a contar quando for marcado como realizado numa OS de Plano de Manutenção. O alerta usa a maior leitura entre a Frota e o Acompanhamento de Revisão. Itens vencidos podem ter o aviso adiado por até 30 dias, renovável.
          </DialogDescription>
        </DialogHeader>

        <BarraSelecaoLote selecao={selecao} modulo="manutencao" nome="item" nomePlural="itens" urlDe={(id) => `/api/plano-manutencao/${id}`} aoConcluir={() => carregar()} />
        {podeExcluir && itens.length > 1 && <SelecionarTodos selecao={selecao} ids={itens.map((i) => i.id)} />}
        <ul className="divide-y divide-border rounded-md border border-border">
          {itens.length === 0 && <li className="p-4 text-sm text-muted-foreground">Nenhum item no plano.</li>}
          {itens.map((item) => (
            <li key={item.id} className={`flex flex-wrap items-center justify-between gap-2 p-3 text-sm ${item.vencido && !item.adiado ? "bg-red-100 text-red-900" : item.adiado ? "bg-amber-100 text-amber-900" : ""}`}>
              <span className="flex items-start gap-2">
                {podeExcluir && <CaixaSelecao selecao={selecao} id={item.id} rotulo={item.nome} className="mt-0.5" />}
                <span>
                <strong>{item.nome}</strong>
                <span className="block text-xs">
                  A cada {[item.intervaloKm ? `${numero(item.intervaloKm)} km` : "", item.intervaloHr ? `${numero(item.intervaloHr)} h` : ""].filter(Boolean).join(" / ")}
                  {" · base "}
                  {[item.intervaloKm ? `${numero(item.ultimaKm)} km` : "", item.intervaloHr ? `${numero(item.ultimaHr)} h` : ""].filter(Boolean).join(" / ")}
                  {item.ultimaData ? ` (${item.ultimaOs || "OS"} em ${dataCurta(item.ultimaData, "")})` : " (inicial)"}
                </span>
                <span className="block text-xs font-semibold">
                  {item.vencido ? (item.adiado ? "VENCIDO (aviso adiado) — " : "VENCIDO — ") : ""}
                  {[situacao(item.faltaKm, "km"), situacao(item.faltaHr, "h")].filter(Boolean).join(" · ")}
                </span>
                {item.adiado && (
                  <span className="block text-xs">
                    Adiado até {dataCurta(item.adiadoAte, "")}{item.adiadoPor ? ` por ${item.adiadoPor}` : ""}
                  </span>
                )}
                </span>
              </span>
              <span className="flex gap-1">
                {podeAdiar && item.vencido && item.adiavel !== false && (
                  <Button size="sm" variant="outline" onClick={() => adiar(item)}>{item.adiado ? "Renovar adiamento" : "Adiar aviso"}</Button>
                )}
                {podeEditar && (
                  <Button size="icon" variant="ghost" aria-label="Editar item" onClick={() => {
                    setEditando(item.id);
                    setForm({ nome: item.nome, intervaloKm: String(item.intervaloKm ?? ""), intervaloHr: String(item.intervaloHr ?? ""), baseKm: String(item.baseKm ?? ""), baseHr: String(item.baseHr ?? "") });
                  }}>
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
                {podeExcluir && (
                  <Button size="icon" variant="ghost" aria-label="Excluir item" onClick={() => excluir(item)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </span>
            </li>
          ))}
        </ul>

        {podeEditar && (
          <div className="space-y-3 rounded-md border border-border p-3">
            <p className="text-sm font-semibold">{editando ? "Alterar item" : "Incluir item"}</p>
            <div className="space-y-1">
              <Label htmlFor="plano-nome">Item *</Label>
              <Input id="plano-nome" list="plano-sugestoes" maxLength={120} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
              <datalist id="plano-sugestoes">{SUGESTOES.map((s) => <option key={s} value={s} />)}</datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {campo("intervaloKm", "A cada (KM)")}
              {campo("intervaloHr", "A cada (horas)")}
            </div>
            <div className="flex justify-end gap-2">
              {editando && <Button variant="outline" onClick={limpar}>Cancelar</Button>}
              <Button onClick={salvar} disabled={salvando}>{salvando ? "Salvando..." : editando ? "Salvar item" : "Incluir"}</Button>
            </div>
          </div>
        )}

        {historico.length > 0 && (
          <div>
            <p className="mb-1 text-sm font-semibold">Histórico</p>
            <ul className="max-h-48 divide-y divide-border overflow-y-auto text-xs">
              {historico.map((h) => (
                <li key={`${h.itemId}-${h.osId}`} className="py-1.5">
                  {dataCurta(h.data, "")} · {h.osNum || "OS"} · <strong>{h.nome}</strong>
                  {h.km != null ? ` · ${numero(h.km)} km` : ""}{h.hr != null ? ` · ${numero(h.hr)} h` : ""}{h.usuario ? ` · ${h.usuario}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Itens do plano vencidos agora ou que vencem com a leitura informada (KM/horímetro). */
export function itensAVencer<T extends { vencido: boolean; ultimaKm?: number | null; ultimaHr?: number | null; intervaloKm?: number | null; intervaloHr?: number | null }>(
  itens: T[], km?: string | number | null, hr?: string | number | null,
): T[] {
  const alcancou = (leitura: string | number | null | undefined, base?: number | null, intervalo?: number | null) =>
    leitura !== "" && leitura != null && Number(leitura) > 0 && base != null && Boolean(intervalo) && Number(leitura) >= base + Number(intervalo);
  return itens.filter((i) => i.vencido || alcancou(km, i.ultimaKm, i.intervaloKm) || alcancou(hr, i.ultimaHr, i.intervaloHr));
}

/** Itens realizados na OS de Plano de Manutenção. manual = o usuário mexeu; pronto = a lista já carregou. */
export type SelecaoPlano = { ids: number[]; manual: boolean; pronto: boolean };
export const SELECAO_PLANO_VAZIA: SelecaoPlano = { ids: [], manual: false, pronto: false };

/**
 * Na OS: mostra os itens do plano do veículo. Os vencidos pelo KM/horímetro da OS já vêm marcados como
 * "a realizar"; o usuário pode desmarcar ou marcar outro que adiantou. Só os marcados recomeçam a contar.
 * Em OS que não é de plano, só alerta os vencidos.
 */
export function PlanoNaOS({ equipamentoId, osId, km, hr, ehPlano, selecao, onSelecao }: {
  equipamentoId: string;
  osId?: string | null;
  km?: string | number;
  hr?: string | number;
  ehPlano: boolean;
  selecao: SelecaoPlano;
  onSelecao: (s: SelecaoPlano) => void;
}) {
  const [itens, setItens] = useState<Item[]>([]);
  const [carregado, setCarregado] = useState(false);
  // a aba da OS desmonta este bloco: a seleção mora no pai e não é refeita ao voltar
  const atual = useRef(selecao);
  atual.current = selecao;

  useEffect(() => {
    let ativo = true;
    setItens([]);
    setCarregado(false);
    if (!equipamentoId) return;
    Promise.all([
      buscar<Item[]>(`/api/plano-manutencao?equipamentoId=${equipamentoId}`),
      osId ? buscar<Execucao[]>(`/api/plano-manutencao/historico?equipamentoId=${equipamentoId}`) : Promise.resolve(null),
    ])
      .then(([lista, feitas]) => {
        if (!ativo) return;
        setItens(Array.isArray(lista) ? lista : []);
        setCarregado(true);
        // OS já gravada: vêm marcados os itens que ela realizou (se a seleção ainda não foi feita)
        if (osId && Array.isArray(feitas) && !atual.current.pronto) {
          const ids = feitas.filter((x) => x.osId === osId).map((x) => x.itemId);
          // OS sem item lançado (ex.: era corretiva e virou plano): a marcação segue a leitura, como numa OS nova
          onSelecao({ ids, manual: ids.length > 0, pronto: true });
        }
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
    // onSelecao muda a cada render do pai; a lista só recarrega quando muda o veículo ou a OS
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equipamentoId, osId]);

  const vencidos = itensAVencer(itens, km, hr);
  const idsVencidos = vencidos.map((i) => i.id).join(",");

  // enquanto o usuário não mexe, a marcação acompanha o KM/horímetro digitado
  useEffect(() => {
    if (!carregado || selecao.manual || (osId && !selecao.pronto)) return;
    onSelecao({ ids: idsVencidos ? idsVencidos.split(",").map(Number) : [], manual: false, pronto: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carregado, selecao.manual, selecao.pronto, idsVencidos]);

  if (!itens.length || (!ehPlano && !vencidos.length)) return null;

  if (!ehPlano) {
    return (
      <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-800 sm:col-span-2">
        <p className="font-semibold">Plano a realizar: {vencidos.map((i) => i.nome).join(", ")}</p>
      </div>
    );
  }

  const marcados = new Set(selecao.ids);
  const alternar = (id: number) =>
    onSelecao({ ids: marcados.has(id) ? selecao.ids.filter((x) => x !== id) : [...selecao.ids, id], manual: true, pronto: true });

  return (
    <div className={`rounded-lg border p-3 text-xs sm:col-span-2 ${vencidos.length ? "border-red-300 bg-red-50 text-red-800" : "border-border text-muted-foreground"}`}>
      <p className="font-semibold">
        {vencidos.length ? `Plano a realizar: ${vencidos.map((i) => i.nome).join(", ")}` : "Nenhum item do plano vencido com esta leitura."}
      </p>
      <p className="mb-2">Marque os itens realizados nesta OS. Só eles recomeçam a contar do KM/horímetro desta OS.</p>
      <ul className="space-y-1">
        {itens.map((i) => (
          <li key={i.id}>
            <label className="flex cursor-pointer items-center gap-2 text-foreground">
              <input type="checkbox" className="h-4 w-4" checked={marcados.has(i.id)} onChange={() => alternar(i.id)} />
              <span>
                {i.nome}
                {vencidos.includes(i) && <strong className="ml-1 text-red-700">(vencido)</strong>}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
