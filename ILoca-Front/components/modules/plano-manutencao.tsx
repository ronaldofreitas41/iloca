"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usuarioLogado, usuarioPode } from "@/lib/permissoes-client";
import { avisoErro, chamarApi, dataCurta, deleteRegistro, mensagemErro } from "@/lib/utils";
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
};
type Execucao = { itemId: number; nome: string; osId: string; osNum?: string | null; data: string; km?: number | null; hr?: number | null; usuario?: string | null };
type Veiculo = { id: string | number; nome: string; km?: number | string | null; hr?: number | string | null };

const SUGESTOES = ["Revisão preventiva", "Óleo do motor", "Óleo da transmissão", "Óleo do diferencial", "Óleo hidráulico", "Filtros", "Correias"];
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

  // a base inicial vem do KM/horímetro do cadastro da frota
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
  const selecao = useSelecaoLote(itens.map((i) => i.id));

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
            O alerta usa a leitura do Acompanhamento de Revisão. A base de cada item é o maior KM/horímetro das OS em que ele foi marcado; antes disso, o KM/horímetro inicial do cadastro da frota. A próxima revisão da OS e do Acompanhamento vem deste plano.
          </DialogDescription>
        </DialogHeader>

        <BarraSelecaoLote selecao={selecao} modulo="manutencao" nome="item" nomePlural="itens" urlDe={(id) => `/api/plano-manutencao/${id}`} aoConcluir={() => carregar()} />
        {podeExcluir && itens.length > 1 && <SelecionarTodos selecao={selecao} ids={itens.map((i) => i.id)} />}
        <ul className="divide-y divide-border rounded-md border border-border">
          {itens.length === 0 && <li className="p-4 text-sm text-muted-foreground">Nenhum item no plano.</li>}
          {itens.map((item) => (
            <li key={item.id} className={`flex flex-wrap items-center justify-between gap-2 p-3 text-sm ${item.vencido ? "bg-red-100 text-red-900" : ""}`}>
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
                  {item.vencido ? "VENCIDO — " : ""}
                  {[situacao(item.faltaKm, "km"), situacao(item.faltaHr, "h")].filter(Boolean).join(" · ")}
                </span>
                </span>
              </span>
              <span className="flex gap-1">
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
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {campo("intervaloKm", "A cada (KM)")}
              {campo("baseKm", "KM inicial")}
              {campo("intervaloHr", "A cada (horas)")}
              {campo("baseHr", "Horímetro inicial")}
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

/** Na OS: marca os itens do plano que estão sendo feitos; eles viram a nova base ao salvar. */
export function PlanoNaOS({ equipamentoId, osId, marcados, onChange }: { equipamentoId: string; osId?: string; marcados?: string[]; onChange: (ids: string[]) => void }) {
  const [itens, setItens] = useState<Item[]>([]);

  useEffect(() => {
    let ativo = true;
    setItens([]);
    if (!equipamentoId) return;
    Promise.all([
      buscar<Item[]>(`/api/plano-manutencao?equipamentoId=${equipamentoId}`),
      buscar<Execucao[]>(`/api/plano-manutencao/historico?equipamentoId=${equipamentoId}`),
    ])
      .then(([lista, feitas]) => {
        if (!ativo || !Array.isArray(lista)) return;
        setItens(lista);
        // na edição começa com o que a OS já tinha; troca de veículo descarta o que não é dele
        const anteriores = marcados ?? (Array.isArray(feitas) ? feitas : []).filter((h) => osId && h.osId === osId).map((h) => String(h.itemId));
        onChange(anteriores.filter((id) => lista.some((i) => String(i.id) === id)));
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
    // só recarrega quando muda o veículo ou a OS
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [equipamentoId, osId]);

  if (!itens.length) return null;
  const selecionados = marcados ?? [];
  return (
    <fieldset className="space-y-2 rounded-lg border border-border p-3 sm:col-span-2">
      <legend className="px-1 text-xs font-bold uppercase text-muted-foreground">Plano de manutenção — marque o que será feito</legend>
      {itens.map((item) => {
        const id = String(item.id);
        return (
          <label key={id} className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm ${item.vencido ? "bg-red-100 text-red-900" : ""}`}>
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={selecionados.includes(id)}
              onChange={(e) => onChange(e.target.checked ? [...selecionados, id] : selecionados.filter((s) => s !== id))}
            />
            <span>
              {item.nome}
              <span className="ml-2 text-xs opacity-80">{[situacao(item.faltaKm, "km"), situacao(item.faltaHr, "h")].filter(Boolean).join(" · ")}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
