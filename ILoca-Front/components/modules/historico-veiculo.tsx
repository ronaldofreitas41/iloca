"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { chamarApi, dataCurta, formatCurrency, mensagemErro } from "@/lib/utils";

/** Depois de vendido, o veículo ainda fica este tempo na lista da frota antes de ir para os arquivados. */
export const DIAS_ATE_ARQUIVAR = 180;

type Veiculo = { id: string | number; placa?: string | null; frota?: string | null; status?: string | null; observacoes?: string | null };
type Os = { id: string; osNum?: string | null; eqId?: string | null; placa?: string | null; tipo?: string | null; en?: string | null; lancs?: unknown };
type Despesa = { id: string; num_desp?: string | null; descricao?: string | null; placa?: string | null; valor: number | string; data_vencimento?: string | null; status_disp?: string | null; rateio?: { placa: string; valor: number }[] | null };

const chave = (placa?: string | null) => (placa ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();

/** A data da venda fica no registro que a venda grava nas observações do veículo. */
export function dataDaVenda(v: Veiculo): Date | null {
  if ((v.status ?? "").toLowerCase() !== "vendido") return null;
  const ultima = [...(v.observacoes ?? "").matchAll(/vendido em (\d{2})\/(\d{2})\/(\d{4}) para/g)].pop();
  return ultima ? new Date(Number(ultima[3]), Number(ultima[2]) - 1, Number(ultima[1])) : null;
}

export function arquivado(v: Veiculo) {
  const venda = dataDaVenda(v);
  return !!venda && (Date.now() - venda.getTime()) / 86_400_000 > DIAS_ATE_ARQUIVAR;
}

function lista<T>(resposta: unknown): T[] {
  const dados = Array.isArray(resposta) ? resposta : (resposta as { data?: unknown } | null)?.data;
  return Array.isArray(dados) ? (dados as T[]) : [];
}

function totalDaOs(os: Os) {
  let itens = os.lancs;
  if (typeof itens === "string") {
    try { itens = JSON.parse(itens); } catch { return 0; }
  }
  return Array.isArray(itens)
    ? itens.reduce((t: number, i: { qtd?: unknown; val?: unknown }) => t + (Number(i.qtd) || 0) * (Number(i.val) || 0), 0)
    : 0;
}

/** Consulta das despesas e das OS de um veículo (vendido ou arquivado). Só leitura. */
export function HistoricoVeiculo({ veiculo, onFechar }: { veiculo: Veiculo | null; onFechar: () => void }) {
  const [ordens, setOrdens] = useState<Os[] | null>(null);
  const [despesas, setDespesas] = useState<Despesa[] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    setOrdens(null);
    setDespesas(null);
    setErro("");
    if (!veiculo) return;
    let ativo = true;
    const placa = chave(veiculo.placa);
    const falhou = (e: unknown) => ativo && setErro(mensagemErro(e, "Não foi possível carregar o histórico."));
    chamarApi<unknown>("/api/manutencoes?mes=todos", "GET", undefined, { semBarra: true })
      .then((r) => ativo && setOrdens(lista<Os>(r).filter((o) => String(o.eqId) === String(veiculo.id) || (!!placa && chave(o.placa) === placa))))
      .catch(falhou);
    chamarApi<unknown>("/api/despesas", "GET", undefined, { semBarra: true })
      .then((r) => {
        if (!ativo) return;
        setDespesas(lista<Despesa>(r).flatMap((d) => {
          if (!placa) return [];
          // em despesa rateada entra só a parte deste veículo
          if (d.rateio?.length) return d.rateio.filter((p) => chave(p.placa) === placa).map((p) => ({ ...d, valor: p.valor }));
          return chave(d.placa) === placa ? [d] : [];
        }));
      })
      .catch(falhou);
    return () => { ativo = false; };
  }, [veiculo]);

  const venda = veiculo ? dataDaVenda(veiculo) : null;

  return (
    <Dialog open={!!veiculo} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Histórico — {veiculo?.placa || veiculo?.frota || "veículo"}</DialogTitle>
          <DialogDescription>{venda ? `Vendido em ${venda.toLocaleDateString("pt-BR")}.` : "Despesas e ordens de serviço do veículo."}</DialogDescription>
        </DialogHeader>
        {erro && <p className="text-sm text-destructive">{erro}</p>}

        <div>
          <p className="mb-1 text-sm font-semibold">
            Manutenção — {ordens ? `${ordens.length} OS, ${formatCurrency(ordens.reduce((t, o) => t + totalDaOs(o), 0))}` : "carregando..."}
          </p>
          <ul className="max-h-60 divide-y divide-border overflow-y-auto text-xs">
            {ordens?.map((o) => (
              <li key={o.id} className="flex justify-between gap-2 py-1.5">
                <span>{dataCurta(o.en, "-")} · {o.osNum || "OS"} · {o.tipo === "PREVENTIVA" ? "Plano de Manutenção" : o.tipo || "-"}</span>
                <strong>{formatCurrency(totalDaOs(o))}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-1 text-sm font-semibold">
            Despesas — {despesas ? `${despesas.length}, ${formatCurrency(despesas.reduce((t, d) => t + (Number(d.valor) || 0), 0))}` : "carregando..."}
          </p>
          <ul className="max-h-60 divide-y divide-border overflow-y-auto text-xs">
            {despesas?.map((d) => (
              <li key={d.id} className="flex justify-between gap-2 py-1.5">
                <span>{dataCurta(d.data_vencimento, "-")} · {d.num_desp} · {d.descricao} ({d.status_disp})</span>
                <strong className="whitespace-nowrap">{formatCurrency(d.valor)}</strong>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
