/**
 * Leitura de boleto pela linha digitável (47/48 dígitos) ou pelo código de barras (44).
 * Boleto bancário traz valor e vencimento; conta de consumo/tributo (começa com 8) traz só o valor.
 */
export type Boleto = { codigo: string; valor: number | null; vencimento: string | null };

function mod10(numeros: string) {
  let soma = 0;
  for (let i = numeros.length - 1, peso = 2; i >= 0; i--, peso = peso === 2 ? 1 : 2) {
    const p = Number(numeros[i]) * peso;
    soma += p > 9 ? p - 9 : p;
  }
  return (10 - (soma % 10)) % 10;
}

function restoMod11(numeros: string) {
  let soma = 0;
  for (let i = numeros.length - 1, peso = 2; i >= 0; i--, peso = peso === 9 ? 2 : peso + 1) soma += Number(numeros[i]) * peso;
  return soma % 11;
}

/** O "fator de vencimento" tem 4 dígitos e reiniciou em 1000 no dia 22/02/2025: vale a data mais próxima de hoje. */
function vencimentoDoFator(fator: number, hoje: Date) {
  if (fator < 1000) return null;
  const dia = 86_400_000;
  const antiga = Date.UTC(1997, 9, 7) + fator * dia;
  const nova = Date.UTC(2025, 1, 22) + (fator - 1000) * dia;
  const escolhida = Math.abs(nova - hoje.getTime()) < Math.abs(antiga - hoje.getTime()) ? nova : antiga;
  return new Date(escolhida).toISOString().slice(0, 10);
}

/** Devolve null quando os dígitos não formam um boleto válido (digito verificador errado, tamanho etc.). */
export function lerBoleto(texto: string, hoje = new Date()): Boleto | null {
  const d = texto.replace(/[\s.\-]/g, "");
  if (!/^\d{44}$|^\d{47,48}$/.test(d)) return null;

  if (d[0] === "8") {
    // arrecadação: a linha digitável tem 4 blocos de 11 dígitos, cada um seguido do seu verificador
    if (d.length === 47) return null;
    const barras = d.length === 48 ? [0, 12, 24, 36].map((i) => d.slice(i, i + 11)).join("") : d;
    const semDv = barras.slice(0, 3) + barras.slice(4);
    const tipo = barras[2];
    let dv: number;
    if (tipo === "6" || tipo === "7") dv = mod10(semDv);
    else if (tipo === "8" || tipo === "9") {
      const resto = restoMod11(semDv);
      dv = resto < 2 ? 0 : resto === 10 ? 1 : 11 - resto;
    } else return null;
    if (dv !== Number(barras[3])) return null;
    // tipos 7 e 9 informam quantidade de moeda, não o valor em reais
    const centavos = tipo === "6" || tipo === "8" ? Number(barras.slice(4, 15)) : 0;
    return { codigo: d, valor: centavos ? centavos / 100 : null, vencimento: null };
  }

  if (d.length === 48) return null;
  const barras = d.length === 47 ? d.slice(0, 4) + d[32] + d.slice(33) + d.slice(4, 9) + d.slice(10, 20) + d.slice(21, 31) : d;
  const resto = 11 - restoMod11(barras.slice(0, 4) + barras.slice(5));
  const dv = resto === 0 || resto === 10 || resto === 11 ? 1 : resto;
  if (dv !== Number(barras[4])) return null;
  const centavos = Number(barras.slice(9, 19));
  return { codigo: d, valor: centavos ? centavos / 100 : null, vencimento: vencimentoDoFator(Number(barras.slice(5, 9)), hoje) };
}
