"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Camera, ImageUp, Loader2, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lerBoleto, type Boleto } from "@/lib/boleto";
import { avisoAtencao, formatCurrency, dataCurta } from "@/lib/utils";

/**
 * Leitura do código de barras do boleto (ITF, 44 dígitos) com o ZXing em WebAssembly:
 * funciona em Android e iPhone. O motor (.wasm) é servido pelo próprio sistema em /zxing/
 * (copiado por scripts/copiar-zxing.mjs) e só é baixado quando a pessoa usa a câmera ou a foto.
 */
type LerCodigos = (imagem: Blob | ImageData) => Promise<string[]>;
let motor: Promise<LerCodigos> | null = null;

function carregarMotor(): Promise<LerCodigos> {
  motor ??= import("zxing-wasm/reader")
    .then(({ prepareZXingModule, readBarcodes }) => {
      prepareZXingModule({
        overrides: {
          locateFile: (caminho: string, prefixo: string) =>
            caminho.endsWith(".wasm") ? "/zxing/zxing_reader.wasm" : prefixo + caminho,
        },
      });
      return async (imagem: Blob | ImageData) =>
        (await readBarcodes(imagem, { formats: ["ITF"], tryHarder: true, maxNumberOfSymbols: 1 }))
          .filter((r) => r.isValid)
          .map((r) => r.text);
    })
    .catch((erro) => {
      motor = null; // permite tentar de novo (ex.: rede caiu)
      throw erro;
    });
  return motor;
}

/** Preenche valor e vencimento a partir do boleto: digitando, colando, com leitor USB, câmera ao vivo ou foto. */
export function LeitorBoleto({ onLido }: { onLido: (boleto: Boleto) => void }) {
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState("");
  const [temCamera, setTemCamera] = useState(false);
  const [lendoFoto, setLendoFoto] = useState(false);
  const [cameraAberta, setCameraAberta] = useState(false);

  // getUserMedia só existe em site seguro (HTTPS ou localhost); fora disso fica só a foto.
  useEffect(() => setTemCamera(Boolean(navigator.mediaDevices?.getUserMedia)), []);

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

  function usarCodigo(codigo: string) {
    setTexto(codigo);
    aplicar(codigo);
  }

  async function fotografar(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    setLendoFoto(true);
    try {
      const ler = await carregarMotor();
      const codigo = (await ler(arquivo)).find((v) => lerBoleto(v));
      if (!codigo) return avisoAtencao("Não consegui ler o código de barras. Aproxime, deixe-o inteiro, reto e nítido na foto, ou digite os números.");
      usarCodigo(codigo);
    } catch {
      avisoAtencao("Não foi possível ler a foto neste aparelho. Digite ou cole os números do boleto.");
    } finally {
      setLendoFoto(false);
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
      <div className="flex flex-wrap gap-2">
        {temCamera && !cameraAberta && (
          <Button type="button" variant="outline" size="sm" onClick={() => setCameraAberta(true)}>
            <Camera className="mr-1 h-4 w-4" /> Ler com a câmera
          </Button>
        )}
        <label className={buttonVariants({ variant: "outline", size: "sm", className: "cursor-pointer" })}>
          {lendoFoto ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ImageUp className="mr-1 h-4 w-4" />}
          {lendoFoto ? "Lendo a foto..." : "Fotografar código de barras"}
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={fotografar} disabled={lendoFoto} />
        </label>
      </div>
      {cameraAberta && (
        <CameraAoVivo
          onLido={(codigo) => {
            setCameraAberta(false);
            usarCodigo(codigo);
          }}
          onFechar={() => setCameraAberta(false)}
        />
      )}
      {resultado && <p className="text-xs text-emerald-600">Lido: {resultado}. Confira antes de salvar.</p>}
    </div>
  );
}

/** Mostra a câmera traseira e procura o código de barras em alguns quadros por segundo. */
function CameraAoVivo({ onLido, onFechar }: { onLido: (codigo: string) => void; onFechar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState("Abrindo a câmera...");
  // callbacks mais recentes sem reiniciar a câmera a cada render do pai
  const retorno = useRef({ onLido, onFechar });
  retorno.current = { onLido, onFechar };

  useEffect(() => {
    let ativo = true;
    let stream: MediaStream | null = null;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const tela = document.createElement("canvas");

    async function iniciar() {
      try {
        const [ler, midia] = await Promise.all([
          carregarMotor(),
          navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          }),
        ]);
        stream = midia;
        if (!ativo || !video.current) return;
        video.current.srcObject = midia;
        await video.current.play();
        setStatus("Aponte para o código de barras do boleto (as barras, não os números).");

        const procurar = async () => {
          const v = video.current;
          if (!ativo || !v) return;
          if (v.videoWidth > 0) {
            tela.width = v.videoWidth;
            tela.height = v.videoHeight;
            const ctx = tela.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0);
              try {
                const codigo = (await ler(ctx.getImageData(0, 0, tela.width, tela.height))).find((c) => lerBoleto(c));
                if (codigo && ativo) {
                  navigator.vibrate?.(80);
                  return retorno.current.onLido(codigo);
                }
              } catch {
                // quadro ruim: tenta o próximo
              }
            }
          }
          espera = setTimeout(procurar, 250);
        };
        procurar();
      } catch (erro) {
        if (!ativo) return;
        const nome = (erro as { name?: string })?.name;
        avisoAtencao(
          nome === "NotAllowedError"
            ? "A câmera foi bloqueada. Libere o acesso à câmera para este site nas configurações do navegador, ou use a foto."
            : "Não foi possível abrir a câmera. Use \"Fotografar código de barras\" ou digite os números.",
        );
        retorno.current.onFechar();
      }
    }

    iniciar();
    return () => {
      ativo = false;
      clearTimeout(espera);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-md bg-black">
        <video ref={video} playsInline muted autoPlay className="aspect-video w-full object-cover" />
        {/* guia: faixa horizontal onde o código deve ficar */}
        <div className="pointer-events-none absolute inset-x-4 top-1/2 h-1/3 -translate-y-1/2 rounded border-2 border-emerald-400/80" />
        <Button type="button" size="icon" variant="secondary" className="absolute right-2 top-2 h-8 w-8" onClick={onFechar} aria-label="Fechar câmera">
          <X className="h-4 w-4" />
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{status} Se não ler, deite o celular, aproxime e evite reflexo.</p>
    </div>
  );
}
