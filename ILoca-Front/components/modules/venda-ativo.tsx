"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NomeCadastroInput } from "@/components/ui/nome-cadastro-input";
import { avisoAtencao, avisoErro, avisoSucesso, chamarApi, formatCurrency, hojeISO, mensagemErro } from "@/lib/utils";

type Veiculo = {
  id: string | number;
  placa?: string | null;
  frota?: string | null;
  possui_implemento?: number | string | boolean | null;
  tipo_implemento?: string | null;
  marca_implemento?: string | null;
  modelo_implemento?: string | null;
};
type ImplementoVeiculo = { id: string | number; numero?: string | null; marca?: string | null; modelo?: string | null; placa?: string | null };
type Parcela = { valor: string; data_vencimento: string };

/** Mesmo dia nos meses seguintes; dia 31 vira o último dia dos meses menores. */
function somarMeses(data: string, meses: number) {
  const [ano, mes, dia] = data.split("-").map(Number);
  const ultimo = new Date(Date.UTC(ano, mes - 1 + meses + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ano, mes - 1 + meses, Math.min(dia, ultimo))).toISOString().slice(0, 10);
}

const centavos = (valor: string) => Math.round(Number(valor.replace(",", ".")) * 100) || 0;

/** Entrada (na data da venda) + saldo dividido em parcelas mensais; a sobra dos centavos vai na última. */
function montarParcelas(valor: string, entrada: string, quantidade: string, primeiro: string, dataVenda: string): Parcela[] {
  const total = centavos(valor);
  const sinal = Math.min(centavos(entrada), total);
  const saldo = total - sinal;
  const n = Math.min(120, Math.max(1, Math.trunc(Number(quantidade)) || 1));
  const lista: Parcela[] = sinal > 0 ? [{ valor: (sinal / 100).toFixed(2), data_vencimento: dataVenda }] : [];
  if (saldo <= 0 || !primeiro) return lista;
  const base = Math.floor(saldo / n);
  for (let i = 0; i < n; i++) {
    const parte = i === n - 1 ? saldo - base * (n - 1) : base;
    lista.push({ valor: (parte / 100).toFixed(2), data_vencimento: somarMeses(primeiro, i) });
  }
  return lista;
}

export function VendaAtivo({ veiculo, implementos, onFechar, onVendido }: {
  veiculo: Veiculo | null;
  implementos: ImplementoVeiculo[];
  onFechar: () => void;
  onVendido: () => void | Promise<void>;
}) {
  const [cliente, setCliente] = useState("");
  const [dataVenda, setDataVenda] = useState(hojeISO());
  const [valor, setValor] = useState("");
  const [entrada, setEntrada] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [primeiro, setPrimeiro] = useState(hojeISO());
  const [parcelas, setParcelas] = useState<Parcela[]>([]);
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [doCadastro, setDoCadastro] = useState(false);
  const [observacoes, setObservacoes] = useState("");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    setCliente("");
    setDataVenda(hojeISO());
    setValor("");
    setEntrada("");
    setQuantidade("1");
    setPrimeiro(hojeISO());
    setEscolhidos([]);
    setDoCadastro(false);
    setObservacoes("");
  }, [veiculo?.id]);

  // mudar as condições refaz a lista; depois cada parcela pode ser ajustada à mão
  useEffect(() => {
    setParcelas(montarParcelas(valor, entrada, quantidade, primeiro, dataVenda));
  }, [valor, entrada, quantidade, primeiro, dataVenda]);

  const temImplementoDoCadastro = Number(veiculo?.possui_implemento) === 1;
  const soma = parcelas.reduce((total, p) => total + centavos(p.valor), 0);
  const diferenca = centavos(valor) - soma;

  function ajustar(indice: number, campo: keyof Parcela, novo: string) {
    setParcelas((atual) => atual.map((p, i) => (i === indice ? { ...p, [campo]: novo } : p)));
  }

  async function vender() {
    if (!veiculo) return;
    if (!cliente.trim()) return avisoAtencao("Informe o cliente.");
    if (!dataVenda) return avisoAtencao("Informe a data da venda.");
    if (centavos(valor) <= 0) return avisoAtencao("Informe o valor da venda.");
    if (diferenca !== 0) return avisoAtencao("A soma das parcelas precisa ser igual ao valor da venda.");
    if (!window.confirm(`Confirmar a venda de ${veiculo.placa || veiculo.frota || "veículo"} por ${formatCurrency(centavos(valor) / 100)}?`)) return;
    setSalvando(true);
    try {
      await chamarApi(`/api/equipamentos/${veiculo.id}/venda`, "POST", {
        cliente: cliente.trim(),
        data_venda: dataVenda,
        valor: (centavos(valor) / 100).toFixed(2),
        parcelas: parcelas.map((p) => ({ valor: (centavos(p.valor) / 100).toFixed(2), data_vencimento: p.data_vencimento })),
        implementos: escolhidos.map(Number),
        implemento_do_cadastro: doCadastro,
        observacoes,
      });
      avisoSucesso("Venda registrada. As parcelas entram no Contas a Receber em instantes.");
      await onVendido();
      onFechar();
    } catch (erro) {
      avisoErro(mensagemErro(erro, "Não foi possível registrar a venda."));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Dialog open={Boolean(veiculo)} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto bg-card sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Venda de ativo — {veiculo?.placa || veiculo?.frota || "veículo"}</DialogTitle>
          <DialogDescription>O veículo passa para Vendido e as parcelas vão para o Contas a Receber.</DialogDescription>
        </DialogHeader>

        {(implementos.length > 0 || temImplementoDoCadastro) && (
          <fieldset className="space-y-2 rounded-md border border-border p-3 text-sm">
            <legend className="px-1 font-semibold">Implemento na venda</legend>
            <p className="text-xs text-muted-foreground">Marque o que vai junto. Sem marcar, a venda é só do veículo.</p>
            {temImplementoDoCadastro && (
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={doCadastro} onChange={(e) => setDoCadastro(e.target.checked)} />
                {[veiculo?.tipo_implemento, veiculo?.marca_implemento, veiculo?.modelo_implemento].filter(Boolean).join(" ") || "Implemento do cadastro"}
              </label>
            )}
            {implementos.map((i) => (
              <label key={i.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={escolhidos.includes(String(i.id))}
                  onChange={(e) => setEscolhidos((atual) => (e.target.checked ? [...atual, String(i.id)] : atual.filter((x) => x !== String(i.id))))}
                />
                {[i.numero, i.marca, i.modelo, i.placa].filter(Boolean).join(" · ")}
              </label>
            ))}
          </fieldset>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="va-cliente">Cliente *</Label>
            <NomeCadastroInput id="va-cliente" fontes={["clientes"]} value={cliente} onChange={setCliente} aviso="Cliente não encontrado no cadastro. Confira o nome." />
          </div>
          <div className="space-y-1">
            <Label htmlFor="va-data">Data da venda *</Label>
            <Input id="va-data" type="date" value={dataVenda} onChange={(e) => setDataVenda(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="va-valor">Valor da venda (R$) *</Label>
            <Input id="va-valor" type="number" min="0" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="va-entrada">Entrada (R$)</Label>
            <Input id="va-entrada" type="number" min="0" step="0.01" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="va-qtd">Nº de parcelas</Label>
            <Input id="va-qtd" type="number" min="1" max="120" value={quantidade} onChange={(e) => setQuantidade(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="va-primeiro">1º vencimento</Label>
            <Input id="va-primeiro" type="date" value={primeiro} onChange={(e) => setPrimeiro(e.target.value)} />
          </div>
        </div>

        {parcelas.length > 0 && (
          <div className="space-y-2 rounded-md border border-border p-3">
            <p className="text-sm font-semibold">Parcelas</p>
            <ul className="max-h-48 space-y-2 overflow-y-auto">
              {parcelas.map((p, i) => (
                <li key={i} className="grid grid-cols-[48px_1fr_1fr] items-center gap-2 text-xs">
                  <span>{i + 1}/{parcelas.length}</span>
                  <Input type="number" min="0" step="0.01" aria-label={`Valor da parcela ${i + 1}`} value={p.valor} onChange={(e) => ajustar(i, "valor", e.target.value)} />
                  <Input type="date" aria-label={`Vencimento da parcela ${i + 1}`} value={p.data_vencimento} onChange={(e) => ajustar(i, "data_vencimento", e.target.value)} />
                </li>
              ))}
            </ul>
            {diferenca !== 0 && (
              <p className="text-xs text-destructive">
                {diferenca > 0 ? "Falta distribuir" : "Passou do valor"} {formatCurrency(Math.abs(diferenca) / 100)}.
              </p>
            )}
          </div>
        )}

        <div className="space-y-1">
          <Label htmlFor="va-obs">Observações</Label>
          <Input id="va-obs" maxLength={200} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onFechar} disabled={salvando}>Cancelar</Button>
          <Button onClick={vender} disabled={salvando}>{salvando ? "Salvando..." : "Registrar venda"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
