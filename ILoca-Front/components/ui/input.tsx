import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn, DATA_MAXIMA, DATA_MINIMA, dataBrValida, dataIsoValida, avisoErro } from "@/lib/utils";

/** Ao sair de um campo de data com valor inválido ou incompleto, limpa o campo e avisa. */
function recusarDataInvalida(campo: HTMLInputElement, formato: "iso" | "br") {
  const valida = formato === "iso" ? dataIsoValida : dataBrValida
  // badInput: o navegador tem algo digitado que não forma uma data (ex.: 31/02), e o valor vem vazio.
  if (!campo.validity.badInput && (!campo.value || valida(campo.value))) return
  // Passa pelo setter nativo e dispara "input" para o React atualizar o formulário.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(campo, "")
  campo.dispatchEvent(new Event("input", { bubbles: true }))
  avisoErro("Data inválida. Informe uma data que exista, entre 1900 e 2100.")
}

function Input({
  className,
  type,
  onChange,
  onBlur,
  dataBr,
  ...props
}: React.ComponentProps<"input"> & {
  /** Campo de texto que recebe data no formato DD/MM/AAAA. */
  dataBr?: boolean
}) {
  const formatoData = type === "date" ? "iso" : dataBr ? "br" : null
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
      {...(type === "date" ? { min: DATA_MINIMA, max: DATA_MAXIMA } : {})}
      {...props}
      value={value}
      onBlur={(event) => {
        if (formatoData) recusarDataInvalida(event.target, formatoData)
        onBlur?.(event)
      }}
      onChange={(event) => {
        if (type === "number") setDigitado(event.target.value)
        onChange?.(event)
      }}
    />
  )
}

export { Input }
