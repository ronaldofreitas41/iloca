"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import { formatCurrency } from "@/lib/utils";

export type LinhaRateio = { placa: string; valor: string };

/** Soma em centavos, sem erro de ponto flutuante. */
export const emCentavos = (valores: number[]) => valores.reduce((t, v) => t + Math.round(v * 100), 0);

/** Divide um valor (um boleto) entre várias placas, escolhidas da frota ou digitadas. */
export function RateioPlacas({ linhas, onChange, placas, total }: {
  linhas: LinhaRateio[];
  onChange: (linhas: LinhaRateio[]) => void;
  placas: string[];
  total: number;
}) {
  const [busca, setBusca] = useState("");
  const marcadas = new Set(linhas.map((l) => l.placa));
  const frota = placas.filter((p) => p.toUpperCase().includes(busca.trim().toUpperCase()));
  const falta = emCentavos([total]) - emCentavos(linhas.map((l) => Number(l.valor) || 0));

  const alterar = (indice: number, campo: keyof LinhaRateio, valor: string) =>
    onChange(linhas.map((l, i) => (i === indice ? { ...l, [campo]: valor } : l)));

  // os centavos que sobram da divisão ficam na última placa
  const dividirIgual = () => {
    const centavos = emCentavos([total]);
    const parte = Math.floor(centavos / linhas.length);
    onChange(linhas.map((l, i) => ({ ...l, valor: ((i === linhas.length - 1 ? centavos - parte * i : parte) / 100).toFixed(2) })));
  };

  return (
    <div className="space-y-3 rounded-md border border-border p-3">
      <div className="space-y-2">
        <Input placeholder="Buscar placa da frota..." value={busca} onChange={(e) => setBusca(e.target.value)} className="bg-input border-border" />
        <div className="flex max-h-32 flex-wrap gap-x-4 gap-y-1 overflow-y-auto">
          {frota.map((placa) => (
            <label key={placa} className="flex items-center gap-1 font-mono text-xs text-foreground">
              <input
                type="checkbox"
                checked={marcadas.has(placa)}
                onChange={(e) => onChange(e.target.checked ? [...linhas, { placa, valor: "" }] : linhas.filter((l) => l.placa !== placa))}
              />
              {placa}
            </label>
          ))}
        </div>
      </div>

      {linhas.map((linha, indice) => (
        <div key={indice} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
          <Input aria-label="Placa" placeholder="Placa" value={linha.placa} onChange={(e) => alterar(indice, "placa", e.target.value.toUpperCase())} className="bg-input border-border" />
          <InputMoeda placeholder="Valor (R$)" value={linha.valor} onValueChange={(v) => alterar(indice, "valor", v)} className="bg-input border-border" />
          <Button type="button" variant="ghost" size="icon" title="Remover" className="h-8 w-8 text-destructive" onClick={() => onChange(linhas.filter((_, i) => i !== indice))}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => onChange([...linhas, { placa: "", valor: "" }])}>
          <Plus className="mr-1 h-4 w-4" /> Incluir placa manual
        </Button>
        {linhas.length > 0 && total > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={dividirIgual}>Dividir igualmente</Button>
        )}
      </div>

      <p className={`text-xs font-semibold ${falta === 0 && total > 0 ? "text-green-600" : "text-amber-600"}`}>
        {linhas.length} placa(s) — total {formatCurrency(total)}
        {falta > 0 ? ` — falta distribuir ${formatCurrency(falta / 100)}` : falta < 0 ? ` — passou ${formatCurrency(-falta / 100)}` : total > 0 ? " — fechado" : ""}
      </p>
    </div>
  );
}
