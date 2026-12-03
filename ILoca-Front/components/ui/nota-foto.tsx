import { BotaoCamera } from "@/components/ui/botao-camera";
import { useRef, useState, type ChangeEvent } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputMoeda } from "@/components/ui/input-moeda";
import { Label } from "@/components/ui/label";
import { avisoErro, lerImagemComprimida } from "@/lib/utils";

/** Lançamento a partir da foto da nota: o item só entra na OS depois da confirmação, sem baixa no estoque. */
export function LancarPelaFoto({ onConfirmar }: { onConfirmar: (item: { desc: string; val: number; foto: string }) => void }) {
  const arquivo = useRef<HTMLInputElement>(null);
  const [foto, setFoto] = useState("");
  const [desc, setDesc] = useState("");
  const [valor, setValor] = useState("");

  function limpar() {
    setFoto("");
    setDesc("");
    setValor("");
  }

  async function escolher(event: ChangeEvent<HTMLInputElement>) {
    const escolhido = event.target.files?.[0];
    event.target.value = "";
    if (!escolhido) return;
    try {
      const imagem = await lerImagemComprimida(escolhido, 1280, 0.65);
      if (!imagem.startsWith("data:image/")) throw new Error("não é imagem");
      setFoto(imagem);
    } catch {
      avisoErro("Não foi possível carregar a foto da nota.");
    }
  }

  return (
    <div className="space-y-3">
      <input ref={arquivo} type="file" accept="image/*" className="hidden" onChange={escolher} />
      <Button type="button" variant="outline" className="h-9" onClick={() => arquivo.current?.click()}>
        <Camera className="mr-1.5 h-4 w-4" /> Lançar pela foto da nota
      </Button>
      <span className="ml-2"><BotaoCamera onChange={escolher} /></span>
      {foto && (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-muted/20 p-3 sm:flex-row">
          <img src={foto} alt="Foto da nota" className="max-h-80 w-full rounded-md object-contain sm:w-64" />
          <div className="flex-1 space-y-3">
            <p className="text-xs text-muted-foreground">Confira a foto, digite o valor total da nota e confirme o lançamento.</p>
            <div className="space-y-1">
              <Label htmlFor="nota-desc">Descrição</Label>
              <Input id="nota-desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Nota fiscal" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="nota-valor">Valor total *</Label>
              <InputMoeda id="nota-valor" value={valor} onValueChange={setValor} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" onClick={limpar}>Cancelar</Button>
              <Button type="button" variant="outline" onClick={() => arquivo.current?.click()}>Trocar foto</Button>
              <Button
                type="button"
                disabled={!(Number(valor) > 0)}
                onClick={() => {
                  onConfirmar({ desc: desc.trim() || "Nota fiscal", val: Number(valor), foto });
                  limpar();
                }}
              >
                Confirmar lançamento
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Foto da nota anexada a um item: abre e fecha no próprio lugar. */
export function FotoDaNota({ foto }: { foto: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <div className="mt-1">
      <button type="button" className="text-xs font-medium text-blue-600 hover:text-blue-700" onClick={() => setAberta((v) => !v)}>
        {aberta ? "Ocultar nota" : "Ver foto da nota"}
      </button>
      {aberta && <img src={foto} alt="Foto da nota" className="mt-2 max-h-96 w-full max-w-md rounded-md border border-border object-contain" />}
    </div>
  );
}
