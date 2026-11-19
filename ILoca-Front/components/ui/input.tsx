import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, onChange, ...props }: React.ComponentProps<"input">) {
  // Campos numéricos: o valor 0 (ou "0") não pode ficar preso na tela, senão não dá para apagar e digitar
  // outro número. Enquanto o valor for zero, o campo aparece vazio. Se a pessoa digitar o "0" de propósito
  // (ou "0,5"), o texto digitado é mantido.
  const [digitado, setDigitado] = React.useState<string | null>(null)

  let value = props.value
  if (type === "number" && value !== undefined && value !== null && !props.readOnly && !props.disabled) {
    const numero = Number(value)
    const texto = String(value)
    if (digitado !== null && digitado !== "" && Number(digitado) === numero) {
      value = digitado
    } else if (texto.trim() !== "" && numero === 0) {
      value = ""
    }
  }

  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
      value={value}
      onChange={(event) => {
        if (type === "number") setDigitado(event.target.value)
        onChange?.(event)
      }}
    />
  )
}

export { Input }
