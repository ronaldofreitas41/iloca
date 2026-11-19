/**
 * Lê um valor numérico vindo de texto em qualquer formato usual do sistema:
 * "1234.50" (campos numéricos), "1.234,50" e "1234,50" (formato brasileiro) ou "R$ 1.234,50".
 * Evita o erro de tratar "1234.50" como "123450" ao remover pontos de milhar às cegas.
 */
export function lerNumero(valor: unknown): number {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
  const texto = String(valor ?? "").trim().replace(/[^\d,.\-]/g, "");
  if (!texto) return 0;
  const virgula = texto.lastIndexOf(",");
  const ponto = texto.lastIndexOf(".");
  let normalizado = texto;
  if (virgula >= 0 && ponto >= 0) {
    // Os dois separadores: o último é o decimal.
    normalizado = virgula > ponto
      ? texto.replace(/\./g, "").replace(",", ".")
      : texto.replace(/,/g, "");
  } else if (virgula >= 0) {
    normalizado = texto.replace(/\./g, "").replace(",", ".");
  } else if (ponto >= 0 && /^-?\d{1,3}(\.\d{3})+$/.test(texto)) {
    // Só pontos em grupos de 3 dígitos: milhar (ex.: 1.234.567).
    normalizado = texto.replace(/\./g, "");
  }
  const numero = Number(normalizado);
  return Number.isFinite(numero) ? numero : 0;
}
