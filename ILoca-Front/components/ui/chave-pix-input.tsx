"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { avisoChavePix, detectarTipoPix, formatarChavePix, TIPOS_CHAVE_PIX, type TipoChavePix } from "@/lib/pix";

type ChavePixInputProps = {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

/** Chave PIX com a escolha do tipo (telefone, CPF/CNPJ, e-mail ou aleatória) e a máscara correspondente. */
export function ChavePixInput({ id, value, onValueChange, className }: ChavePixInputProps) {
  const [tipo, setTipo] = useState<TipoChavePix | "">(() => detectarTipoPix(value));
  const opcao = TIPOS_CHAVE_PIX.find((t) => t.valor === tipo);
  const aviso = avisoChavePix(tipo, value);

  function trocarTipo(novo: TipoChavePix) {
    const numerico = (t: TipoChavePix | "") => t === "telefone" || t === "cpf_cnpj";
    // entre telefone e CPF/CNPJ os números são reaproveitados; nos demais casos a chave antiga não serve
    if (novo !== tipo) onValueChange(numerico(tipo) && numerico(novo) ? formatarChavePix(novo, value.replace(/\D/g, "")) : "");
    setTipo(novo);
  }

  return (
    <div className="w-full space-y-2">
      <Select value={tipo || undefined} onValueChange={(v) => trocarTipo(v as TipoChavePix)}>
        <SelectTrigger id={`${id}-tipo`} aria-label="Tipo de chave PIX" className={className}>
          <SelectValue placeholder="Selecione o tipo de chave" />
        </SelectTrigger>
        <SelectContent>
          {TIPOS_CHAVE_PIX.map((t) => (
            <SelectItem key={t.valor} value={t.valor}>{t.rotulo}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        id={id}
        type={tipo === "email" ? "email" : "text"}
        inputMode={tipo === "telefone" ? "tel" : tipo === "email" ? "email" : "text"}
        maxLength={150}
        value={value}
        disabled={!tipo}
        placeholder={opcao?.exemplo ?? "Escolha o tipo para digitar a chave"}
        onChange={(e) => tipo && onValueChange(formatarChavePix(tipo, e.target.value))}
        className={className}
        autoComplete="off"
      />
      {aviso && <p className="text-xs text-amber-700">{aviso}</p>}
    </div>
  );
}
