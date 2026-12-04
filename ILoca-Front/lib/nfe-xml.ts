/** Lê o XML de uma NF-e/NFC-e: os valores vêm do próprio arquivo, sem adivinhação. */
export type ItemNota = { desc: string; qtd: number; val: number };
export type Nota = { emitente: string; numero: string; total: number; itens: ItemNota[] };

const ENTIDADES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function decodificar(texto: string) {
  return texto
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, (_, e: string) =>
      e[0] === "#" ? String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTIDADES[e],
    )
    .trim();
}

const blocos = (xml: string, tag: string) => [...xml.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "g"))].map((m) => m[1]);
const bloco = (xml: string, tag: string) => blocos(xml, tag)[0] ?? "";
const texto = (xml: string, tag: string) => decodificar(bloco(xml, tag));
const numero = (xml: string, tag: string) => Number(texto(xml, tag)) || 0;
const centavos = (v: number) => Math.round(v * 100) / 100;

/** Devolve null quando o arquivo não é um XML de NF-e com itens. */
export function lerNotaXml(conteudo: string): Nota | null {
  // alguns emissores usam prefixo (nfe:det)
  const xml = conteudo.replace(/<(\/?)[A-Za-z0-9_]+:/g, "<$1");
  const itens = blocos(xml, "det")
    .map((det) => {
      const prod = bloco(det, "prod");
      return {
        desc: texto(prod, "xProd"),
        qtd: numero(prod, "qCom") || 1,
        val: centavos(numero(prod, "vProd") - numero(prod, "vDesc")),
      };
    })
    .filter((i) => i.desc);
  if (!itens.length) return null;
  const soma = centavos(itens.reduce((t, i) => t + i.val, 0));
  return {
    emitente: texto(bloco(xml, "emit"), "xNome"),
    numero: texto(bloco(xml, "ide"), "nNF"),
    total: numero(bloco(xml, "ICMSTot"), "vNF") || soma,
    itens,
  };
}

/** Itens a lançar: os produtos e, se o total da nota for diferente (frete, impostos, desconto), uma linha de ajuste. */
export function itensDaNota(nota: Nota): ItemNota[] {
  const ajuste = centavos(nota.total - nota.itens.reduce((t, i) => t + i.val, 0));
  if (!ajuste) return nota.itens;
  return [...nota.itens, { desc: `Frete, impostos e ajustes da NF ${nota.numero}`.trim(), qtd: 1, val: ajuste }];
}
