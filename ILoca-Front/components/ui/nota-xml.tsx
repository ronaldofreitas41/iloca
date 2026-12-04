"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { itensDaNota, lerNotaXml, type ItemNota, type Nota } from "@/lib/nfe-xml";
import { avisoErro, formatCurrency } from "@/lib/utils";

/** Importa os produtos do XML da nota: só entram na OS depois da confirmação, sem baixa no estoque. */
export function ImportarNotaXml({ onConfirmar }: { onConfirmar: (itens: ItemNota[]) => void }) {
  const arquivo = useRef<HTMLInputElement>(null);
  const [nota, setNota] = useState<Nota | null>(null);

  async function escolher(event: ChangeEvent<HTMLInputElement>) {
    const escolhido = event.target.files?.[0];
    event.target.value = "";
    if (!escolhido) return;
    setNota(null);
    try {
      if (escolhido.size > 2_000_000) throw new Error("grande demais");
      const lida = lerNotaXml(await escolhido.text());
      if (!lida) return avisoErro("Este arquivo não é um XML de NF-e com produtos.");
      setNota(lida);
    } catch {
      avisoErro("Não foi possível ler o arquivo XML.");
    }
  }

  const itens = nota ? itensDaNota(nota) : [];

  return (
    <div className="space-y-3">
      <input ref={arquivo} type="file" accept=".xml,text/xml,application/xml" className="hidden" onChange={escolher} />
      <Button type="button" variant="outline" className="h-9" onClick={() => arquivo.current?.click()}>
        <FileUp className="mr-1.5 h-4 w-4" /> Importar XML da nota
      </Button>
      {nota && (
        <div className="space-y-2 rounded-md border border-border bg-muted/20 p-3 text-sm">
          <p className="font-semibold">
            NF {nota.numero || "-"} — {nota.emitente || "emitente não informado"}
          </p>
          <ul className="max-h-60 divide-y divide-border overflow-y-auto text-xs">
            {itens.map((item, i) => (
              <li key={i} className="flex justify-between gap-3 py-1">
                <span>{item.qtd.toLocaleString("pt-BR")} × {item.desc}</span>
                <span className="shrink-0">{formatCurrency(item.val)}</span>
              </li>
            ))}
          </ul>
          <p className="text-right">Total da nota: <strong>{formatCurrency(nota.total)}</strong></p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setNota(null)}>Cancelar</Button>
            <Button type="button" onClick={() => { onConfirmar(itens); setNota(null); }}>Confirmar lançamento</Button>
          </div>
        </div>
      )}
    </div>
  );
}
