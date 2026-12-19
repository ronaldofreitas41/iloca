"use client";

import { useCallback, useEffect, useState } from "react";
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

/** Item que já vem pronto para incluir e que nunca pode ser adiado. */
const PREVENTIVA = "Revisão preventiva";
export const ehPreventiva = (nome?: string | null) => (nome ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().includes("preventiva");
const SUGESTOES = [PREVENTIVA, "Óleo do motor", "Óleo da transmissão", "Óleo do diferencial", "Óleo hidráulico", "Filtros", "Correias"];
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
      // veículo sem a preventiva: o formulário já abre com ela, faltando só o intervalo
      if (!(Array.isArray(lista) && lista.some((i) => ehPreventiva(i.nome)))) setForm((f) => (f.nome ? f : { ...f, nome: PREVENTIVA }));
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
            A contagem começa no KM/horímetro da Frota e passa a valer a partir da última OS de Plano de Manutenção, que reinicia todos os itens. O alerta usa a maior leitura entre a Frota e o Acompanhamento de Revisão. Itens vencidos (exceto a revisão preventiva) podem ter o aviso adiado por até 30 dias, renovável.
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
                {item.vencido && item.adiavel === false && (
                  <span className="block text-xs">Revisão preventiva não pode ser adiada: sai da pendência quando a OS for lançada.</span>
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
            {!editando && !itens.some((i) => ehPreventiva(i.nome)) && (
              <p className="text-xs text-amber-600">A revisão preventiva ainda não está no plano: informe o intervalo e clique em Incluir. Ela não pode ser adiada.</p>
            )}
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

/** Na OS: alerta os itens do plano que venceram com o KM/horímetro atual ou o informado na própria OS. */
export function PlanoNaOS({ equipamentoId, km, hr, ehPlano }: { equipamentoId: string; km?: string | number; hr?: string | number; ehPlano: boolean }) {
  const [itens, setItens] = useState<Item[]>([]);

  useEffect(() => {
    let ativo = true;
    setItens([]);
    if (!equipamentoId) return;
    buscar<Item[]>(`/api/plano-manutencao?equipamentoId=${equipamentoId}`)
      .then((lista) => ativo && Array.isArray(lista) && setItens(lista))
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [equipamentoId]);

  const passou = (leitura: string | number | undefined, base?: number | null, intervalo?: number | null) =>
    base != null && Boolean(intervalo) && Number(leitura) >= base + Number(intervalo);
  const vencidos = itens.filter((i) => i.vencido || passou(km, i.ultimaKm, i.intervaloKm) || passou(hr, i.ultimaHr, i.intervaloHr));

  if (!itens.length || (!ehPlano && !vencidos.length)) return null;
  return (
    <div className={`rounded-lg border p-3 text-xs sm:col-span-2 ${vencidos.length ? "border-red-300 bg-red-50 text-red-800" : "border-border text-muted-foreground"}`}>
      <p className="font-semibold">
        {vencidos.length ? `Plano a realizar: ${vencidos.map((i) => i.nome).join(", ")}` : "Nenhum item do plano vencido."}
      </p>
      {ehPlano && <p>Ao salvar, os itens do plano ({itens.length}) recomeçam a contar do KM/horímetro desta OS.</p>}
    </div>
  );
}
