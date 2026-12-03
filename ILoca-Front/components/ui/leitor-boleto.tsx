"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { Camera } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lerBoleto, type Boleto } from "@/lib/boleto";
import { avisoAtencao, formatCurrency, dataCurta } from "@/lib/utils";

type Detector = { detect: (imagem: ImageBitmap) => Promise<{ rawValue: string }[]> };
type JanelaComDetector = { BarcodeDetector?: new (opcoes: { formats: string[] }) => Detector };

/** Preenche valor e vencimento a partir do boleto. A foto só funciona onde o navegador lê código de barras. */
export function LeitorBoleto({ onLido }: { onLido: (boleto: Boleto) => void }) {
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState("");
  const [podeFotografar, setPodeFotografar] = useState(false);

  useEffect(() => setPodeFotografar(Boolean((window as unknown as JanelaComDetector).BarcodeDetector)), []);

  function aplicar(codigo: string) {
    const boleto = lerBoleto(codigo);
    if (!boleto) return avisoAtencao("Não reconheci o boleto. Confira se os números estão completos.");
    onLido(boleto);
    setResultado(
      [
        boleto.valor === null ? "valor não informado no boleto" : `valor ${formatCurrency(boleto.valor)}`,
        boleto.vencimento ? `vencimento ${dataCurta(boleto.vencimento, "")}` : "vencimento não informado no boleto",
      ].join(" · "),
    );
  }

  async function fotografar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    const Motor = (window as unknown as JanelaComDetector).BarcodeDetector;
    if (!arquivo || !Motor) return;
    try {
      const imagem = await createImageBitmap(arquivo);
      const lidos = await new Motor({ formats: ["itf"] }).detect(imagem);
      const codigo = lidos.map((l) => l.rawValue).find((v) => lerBoleto(v));
      if (!codigo) return avisoAtencao("Não consegui ler o código de barras. Aproxime, deixe-o inteiro e reto na foto, ou digite os números.");
      setTexto(codigo);
      aplicar(codigo);
    } catch {
      avisoAtencao("Este aparelho não conseguiu ler a foto. Digite ou cole os números do boleto.");
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-border p-3">
      <Label htmlFor="linha-boleto">Boleto: linha digitável ou código de barras</Label>
      <div className="flex gap-2">
        <Input
          id="linha-boleto"
          inputMode="numeric"
          placeholder="Cole, digite ou use um leitor"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setResultado("");
            if (lerBoleto(e.target.value)) aplicar(e.target.value);
          }}
          // leitor de código de barras "digita" e manda Enter
          onKeyDown={(e) => e.key === "Enter" && aplicar(texto)}
        />
        <Button type="button" variant="outline" onClick={() => aplicar(texto)}>Ler</Button>
      </div>
      {podeFotografar && (
        <label className={buttonVariants({ variant: "outline", size: "sm", className: "cursor-pointer" })}>
          <Camera className="mr-1 h-4 w-4" /> Fotografar código de barras
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={fotografar} />
        </label>
      )}
      {resultado && <p className="text-xs text-emerald-600">Lido: {resultado}. Confira antes de salvar.</p>}
    </div>
  );
}
