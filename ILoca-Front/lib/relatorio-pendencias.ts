import type { ItemRelatorio } from "@/lib/types";

const texto = (...partes: unknown[]) => partes.filter(Boolean).join(" · ");

/** O que falta (ou passou) para a revisão, em km e/ou horímetro. */
function leituraRevisao(r: ItemRelatorio) {
  const parte = (falta: unknown, unidade: string) =>
    typeof falta !== "number" ? "" : falta <= 0 ? `passou ${Math.abs(falta).toLocaleString("pt-BR")} ${unidade}` : `faltam ${falta.toLocaleString("pt-BR")} ${unidade}`;
  return texto(parte(r.faltaKm, "km"), parte(r.faltaHr, "h")) || "Marcada como vencida";
}

const BLOCOS: Array<[chave: string, categoria: string, linha: (i: ItemRelatorio) => [string, string, unknown]]> = [
  ["manuais", "Pendência cadastrada", (i) => [String(i.titulo ?? ""), texto(i.descricao, i.responsavel && `responsável: ${i.responsavel}`), i.vencimento]],
  ["contratos", "Contrato a vencer", (i) => [String(i.numero ?? ""), texto(i.contratante, i.obra), i.data_fim]],
  ["medicoesAGerar", "Medição a gerar", (i) => [String(i.numero ?? ""), texto(i.contratante, i.obra), i.cicloFim]],
  ["ajudas", "Motorista/Corretores", (i) => [String(i.motorista ?? ""), texto(i.empresa, i.placa), i.vencimento]],
  ["documentos", "Documento da frota", (i) => [String(i.placa ?? ""), String(i.documento ?? ""), i.vencimento]],
  ["revisoes", "Revisão vencida", (i) => [String(i.placa || i.equipamento || "Sem identificação"), texto(i.placa && i.equipamento, leituraRevisao(i)), null]],
  ["os", "OS em aberto", (i) => [String(i.os_num ?? ""), texto(i.placa, `aberta há ${i.diasAberta} dia(s)`), i.entrada]],
  ["seguros", "Seguro a vencer", (i) => [String(i.seguradora ?? ""), texto(i.numero_apolice && `apólice ${i.numero_apolice}`, ((i.placas as string[]) ?? []).join(", ")), i.data_fim]],
  ["pneus", "Entrada de pneu pendente", (i) => [String(i.os_num ?? ""), texto(i.placa), null]],
  ["romaneios", "Romaneio de reforma", (i) => [String(i.numero ?? ""), texto(i.reformadora), i.previsao_retorno]],
];

export function montarRelatorioPendencias(dados: Record<string, unknown>) {
  const linhas = BLOCOS.flatMap(([chave, categoria, linha]) =>
    ((dados[chave] as ItemRelatorio[]) ?? []).map((item) => {
      const [referencia, detalhe, vencimento] = linha(item);
      return {
        empresa: "Geral",
        categoria,
        referencia: referencia || "-",
        detalhe: detalhe || "-",
        vencimento: vencimento ? String(vencimento).slice(0, 10) : null,
        quantidade: 1,
      };
    }),
  );
  return {
    titulo: "Pendências (posição atual)",
    colunas: [
      { chave: "categoria", rotulo: "Tipo", tipo: "texto" as const },
      { chave: "referencia", rotulo: "Referência", tipo: "texto" as const },
      { chave: "detalhe", rotulo: "Detalhe", tipo: "texto" as const },
      { chave: "vencimento", rotulo: "Vencimento", tipo: "data" as const },
      { chave: "quantidade", rotulo: "Qtd", tipo: "numero" as const },
    ],
    linhas,
    totais: { quantidade: linhas.length },
    somar: ["quantidade"],
  };
}
