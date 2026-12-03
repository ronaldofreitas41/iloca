import type { ChangeEvent } from "react";
import { Camera } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

/**
 * "Abrir câmera" ao lado dos anexos de foto. Só aparece em tela de toque (celular/tablet);
 * o campo de arquivo ao lado continua servindo para escolher da galeria.
 */
export function BotaoCamera({ onChange }: { onChange: (event: ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <label className={buttonVariants({ variant: "outline", size: "sm", className: "mt-2 hidden cursor-pointer pointer-coarse:inline-flex" })}>
      <Camera className="h-4 w-4" />
      Abrir câmera
      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={onChange} />
    </label>
  );
}
