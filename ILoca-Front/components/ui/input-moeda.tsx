import * as React from "react"

import { Input } from "@/components/ui/input"
import type { InputMoedaProps } from "@/lib/types";

/**
 * Campo de valor em reais com máscara "R$ 1.234,50": os dígitos digitados entram pela direita (centavos),
 * igual ao campo de valor dos itens da OS na Manutenção.
 */
function InputMoeda({ value, onValueChange, permitirNegativo = false, placeholder = "R$ 0,00", ...props }: InputMoedaProps) {
  const numero = Number(value)
  const exibido = Number.isFinite(numero) && numero !== 0
    ? numero.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : ""

  return (
    <Input
      {...props}
      type="text"
      inputMode={permitirNegativo ? "text" : "numeric"}
      placeholder={placeholder}
      value={exibido}
      onChange={(event) => {
        const texto = event.target.value
        const centavos = Number(texto.replace(/\D/g, "")) || 0
        const negativo = permitirNegativo && texto.includes("-")
        // Em campo que aceita negativo, "-" sozinho mantém o sinal para o valor digitado em seguida.
        onValueChange(centavos ? ((negativo ? -centavos : centavos) / 100).toFixed(2) : "")
      }}
    />
  )
}

export { InputMoeda }
