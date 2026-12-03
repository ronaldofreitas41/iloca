"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { avisoAtencao } from "@/lib/utils";

type Reconhecimento = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((evento: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((evento: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

const motor = () => {
  const w = window as unknown as { SpeechRecognition?: new () => Reconhecimento; webkitSpeechRecognition?: new () => Reconhecimento };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};

/** Ditado por voz do próprio navegador: entrega o texto falado; o áudio não é guardado pelo sistema. */
export function BotaoDitado({ onTexto }: { onTexto: (texto: string) => void }) {
  const [suportado, setSuportado] = useState(true);
  const [ouvindo, setOuvindo] = useState(false);
  const atual = useRef<Reconhecimento | null>(null);

  useEffect(() => {
    setSuportado(Boolean(motor()));
    // fechou o formulário: para de ouvir e descarta
    return () => {
      if (atual.current) atual.current.onresult = null;
      atual.current?.abort();
    };
  }, []);

  function alternar() {
    if (ouvindo) return atual.current?.stop();
    const Motor = motor();
    if (!Motor) return;
    const r = new Motor();
    r.lang = "pt-BR";
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (evento) => {
      const texto = Array.from(evento.results, (resultado) => resultado[0].transcript).join(" ").trim();
      if (texto) onTexto(texto);
    };
    r.onerror = (evento) => {
      if (evento.error === "aborted") return;
      avisoAtencao(
        evento.error === "not-allowed" || evento.error === "service-not-allowed"
          ? "Libere o microfone para este site nas permissões do navegador."
          : evento.error === "no-speech"
            ? "Não ouvi nada. Toque no botão e fale novamente."
            : "Não foi possível ouvir. Use o microfone do teclado ou digite.",
      );
    };
    r.onend = () => setOuvindo(false);
    atual.current = r;
    try {
      r.start();
      setOuvindo(true);
    } catch {
      avisoAtencao("Não foi possível ligar o microfone.");
    }
  }

  if (!suportado) {
    return <p className="text-xs text-muted-foreground">Este navegador não tem ditado. No celular, use o microfone do teclado.</p>;
  }
  return (
    <Button type="button" variant={ouvindo ? "destructive" : "outline"} className="w-full" onClick={alternar}>
      {ouvindo ? <Square className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
      {ouvindo ? "Ouvindo... toque para parar" : "Falar para preencher"}
    </Button>
  );
}
