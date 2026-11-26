import { formatarCpfCnpj, formatarTelefone } from "./utils";

/**
 * Tipos de chave PIX. O tipo não é gravado no banco: a chave é salva já com a máscara do tipo escolhido,
 * e é por ela que o tipo é reconhecido ao reabrir o cadastro.
 */
export type TipoChavePix = "telefone" | "cpf_cnpj" | "email" | "aleatoria";

export const TIPOS_CHAVE_PIX: { valor: TipoChavePix; rotulo: string; exemplo: string }[] = [
  { valor: "telefone", rotulo: "Telefone", exemplo: "(00) 00000-0000" },
  { valor: "cpf_cnpj", rotulo: "CPF/CNPJ", exemplo: "000.000.000-00 ou 00.000.000/0000-00" },
  { valor: "email", rotulo: "E-mail", exemplo: "nome@empresa.com.br" },
  { valor: "aleatoria", rotulo: "Chave aleatória", exemplo: "123e4567-e89b-12d3-a456-426614174000" },
];

/** Confere os dígitos verificadores: serve para distinguir um CPF de um celular salvos sem máscara. */
function cpfValido(numeros: string) {
  if (numeros.length !== 11 || /^(\d)\1+$/.test(numeros)) return false;
  return [9, 10].every((tamanho) => {
    const soma = [...numeros.slice(0, tamanho)].reduce((total, n, i) => total + Number(n) * (tamanho + 1 - i), 0);
    return ((soma * 10) % 11) % 10 === Number(numeros[tamanho]);
  });
}

/** Tipo de uma chave já cadastrada ("" quando não há chave). */
export function detectarTipoPix(chave: string): TipoChavePix | "" {
  const texto = chave.trim();
  if (!texto) return "";
  if (texto.includes("@")) return "email";
  if (/^(\+|\(\d{2}\))/.test(texto)) return "telefone";
  if (/^(\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/.test(texto)) return "cpf_cnpj";
  if (/^[\d\s.\-/]+$/.test(texto)) {
    const numeros = texto.replace(/\D/g, "");
    if (numeros.length === 14 || cpfValido(numeros)) return "cpf_cnpj";
    if (numeros.length === 10 || numeros.length === 11) return "telefone";
  }
  return "aleatoria";
}

/** Aplica a máscara do tipo ao que foi digitado. */
export function formatarChavePix(tipo: TipoChavePix, valor: string) {
  if (tipo === "telefone") {
    // chave de telefone costuma ser copiada com o código do país
    return formatarTelefone(valor.trim().replace(/^\+55/, ""));
  }
  if (tipo === "cpf_cnpj") return formatarCpfCnpj(valor);
  return valor.replace(/\s/g, "");
}

/** Mensagem quando a chave está incompleta para o tipo ("" quando está certa ou vazia). */
export function avisoChavePix(tipo: TipoChavePix | "", valor: string) {
  if (!tipo || !valor) return "";
  const numeros = valor.replace(/\D/g, "");
  if (tipo === "telefone" && numeros.length < 10) return "Telefone incompleto: informe o DDD e o número.";
  if (tipo === "cpf_cnpj" && numeros.length !== 11 && numeros.length !== 14) return "CPF/CNPJ incompleto.";
  if (tipo === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(valor)) return "E-mail incompleto.";
  return "";
}
