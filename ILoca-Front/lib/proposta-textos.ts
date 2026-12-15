import type { DadosClausulaPrazo, FrasesPersonalizadas } from "@/lib/types";

/**
 * Textos da proposta compartilhados entre a tela e o PDF, para os dois sempre dizerem a mesma coisa
 * e acompanharem fidelidade, multa e prazo informados.
 */

const UNIDADES = [
  "ZERO", "UM", "DOIS", "TRÊS", "QUATRO", "CINCO", "SEIS", "SETE", "OITO", "NOVE", "DEZ", "ONZE", "DOZE",
  "TREZE", "QUATORZE", "QUINZE", "DEZESSEIS", "DEZESSETE", "DEZOITO", "DEZENOVE",
];
const DEZENAS = ["", "", "VINTE", "TRINTA", "QUARENTA", "CINQUENTA", "SESSENTA", "SETENTA", "OITENTA", "NOVENTA"];
const CENTENAS = ["", "CENTO", "DUZENTOS", "TREZENTOS", "QUATROCENTOS", "QUINHENTOS", "SEISCENTOS", "SETECENTOS", "OITOCENTOS", "NOVECENTOS"];

function extensoInteiro(n: number): string {
  if (n < 20) return UNIDADES[n];
  if (n === 100) return "CEM";
  if (n < 100) {
    const resto = n % 10;
    return DEZENAS[Math.floor(n / 10)] + (resto ? ` E ${UNIDADES[resto]}` : "");
  }
  if (n < 1000) {
    const resto = n % 100;
    return CENTENAS[Math.floor(n / 100)] + (resto ? ` E ${extensoInteiro(resto)}` : "");
  }
  return String(n);
}

/** Número por extenso em maiúsculas (0 a 999, com casas decimais lidas dígito a dígito). Ex.: 6 → "SEIS". */
export function porExtenso(valor: number): string {
  if (!Number.isFinite(valor)) return "ZERO";
  const [inteiro, decimais] = Math.abs(valor).toFixed(2).replace(/0+$/, "").replace(/\.$/, "").split(".");
  const base = extensoInteiro(Number(inteiro));
  return decimais ? `${base} VÍRGULA ${decimais.split("").map((d) => UNIDADES[Number(d)]).join(" ")}` : base;
}

const numeroOuPadrao = (valor: unknown, padrao: number) => {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : padrao;
};

const mesesTexto = (n: number) => `${n} (${porExtenso(n)}) ${n === 1 ? "MÊS" : "MESES"}`;

/** Cláusula de prazo, fidelidade e rescisão, já com os valores informados na proposta. */
export function montarClausulaPrazo(dados: DadosClausulaPrazo): string {
  const duracao = numeroOuPadrao(dados.duracao, 12);
  if (dados.multaTipo === "sem_multa") {
    const base = `O presente contrato vigorará pelo prazo de ${duracao} (${porExtenso(duracao).toLowerCase()}) ${duracao === 1 ? "mês" : "meses"}, contados a partir da data de início da locação`;
    const fid = Number(dados.fidelidade);
    // Sem multa, mas com fidelidade mínima informada: vale o pagamento dos aluguéis até o fim da fidelidade.
    if (Number.isFinite(fid) && fid > 0) {
      return `${base}, com fidelidade mínima de ${fid} (${porExtenso(fid).toLowerCase()}) ${fid === 1 ? "mês" : "meses"}.\n\nNa hipótese de rescisão antecipada não haverá incidência de multa compensatória; contudo, a rescisão antes de completado o período de fidelidade mínima obriga a CONTRATANTE ao pagamento dos aluguéis mensais vincendos até o término desse período. Após a fidelidade mínima, a rescisão por qualquer das partes não terá incidência de multa.`;
    }
    return `${base}, não havendo incidência de multa na hipótese de rescisão antecipada por qualquer das partes.`;
  }
  if (dados.multaTipo === "valores_vigencia") {
    return `O presente contrato vigorará pelo prazo de ${duracao} (${porExtenso(duracao).toLowerCase()}) ${duracao === 1 ? "mês" : "meses"}, contados a partir da data de início da locação.\n\nDA RESCISÃO OU DEVOLUÇÃO ANTECIPADA: OS VALORES MENSAIS SÃO DEVIDOS INTEGRALMENTE ATÉ O TERMO FINAL DA VIGÊNCIA CONTRATUAL, AINDA QUE A CONTRATANTE DEVOLVA OS EQUIPAMENTOS, REDUZA A QUANTIDADE CONTRATADA OU ENCERRE A OPERAÇÃO ANTES DESSE PRAZO. A DEVOLUÇÃO ANTECIPADA, TOTAL OU PARCIAL, NÃO REDUZ, NÃO SUSPENDE E NÃO EXTINGUE A OBRIGAÇÃO DE PAGAMENTO DOS MESES REMANESCENTES, POR EQUIPAMENTO, ATÉ O FIM DA VIGÊNCIA. PERMANECEM DEVIDAS AS DESPESAS DE DESMOBILIZAÇÃO E A DEVOLUÇÃO NAS CONDIÇÕES CONTRATUAIS.`;
  }
  const fidelidade = numeroOuPadrao(dados.fidelidade, 6);
  const pct = Number(dados.multaPct);
  const percentual = Number.isFinite(pct) && pct > 0 ? pct : 0;
  const pctTexto = `${percentual.toLocaleString("pt-BR")}% (${porExtenso(percentual)} POR CENTO)`;
  return `1. DO PRAZO: O PRESENTE CONTRATO VIGORARÁ PELO PRAZO MÍNIMO DE ${mesesTexto(duracao)}, CONTADOS A PARTIR DA DATA DE INÍCIO DA LOCAÇÃO.
2. DA FIDELIDADE: OS PRIMEIROS ${mesesTexto(fidelidade)} DE VIGÊNCIA CONSTITUEM PERÍODO DE FIDELIDADE INTEGRAL.
3. DA RESCISÃO ATÉ O ${fidelidade}º MÊS: CASO A RESCISÃO OCORRA ANTES DE COMPLETADO O ${fidelidade}º MÊS DE VIGÊNCIA, A CONTRATANTE OBRIGA-SE AO PAGAMENTO DOS ALUGUÉIS MENSAIS VINCENDOS ATÉ O ENCERRAMENTO DO PERÍODO DE FIDELIDADE, ACRESCIDOS DE MULTA COMPENSATÓRIA DE ${pctTexto}, INCIDENTE SOBRE O SOMATÓRIO DOS ALUGUÉIS MENSAIS REMANESCENTES DO PERÍODO SUBSEQUENTE.
4. DA RESCISÃO APÓS O ${fidelidade}º MÊS: OCORRENDO A RESCISÃO APÓS O ${fidelidade}º MÊS DE VIGÊNCIA, SERÁ DEVIDA MULTA COMPENSATÓRIA DE ${pctTexto}, INCIDENTE SOBRE O SOMATÓRIO DOS ALUGUÉIS MENSAIS REMANESCENTES ATÉ O TERMO FINAL DA VIGÊNCIA CONTRATUAL.

A MESMA REGRA SE APLICA À DEVOLUÇÃO PARCIAL OU REDUÇÃO DA QUANTIDADE DE EQUIPAMENTOS, POR EQUIPAMENTO RETIRADO.`;
}

/** Cláusulas do regime de turnos e medição (cada uma pode ser incluída ou não na proposta). */
/** Garantia padrão de horas por quantidade de turnos: 1 turno = 200 h, 2 turnos = 300 h, 3 turnos = 400 h. */
export const GARANTIA_HORAS_TURNOS: Record<number, number> = { 1: 200, 2: 300, 3: 400 };

export const garantiaDoTurno = (turnos?: number | null) => GARANTIA_HORAS_TURNOS[Number(turnos) || 1] ?? 0;

/** Garantia de horas de cada turno oferecido na proposta, como foi preenchida (pode ser 180 h, 250 h etc.). */
export type GarantiaTurno = { turno: number; horas: number };

type DadosGarantia = {
  cobrancaModo?: string | null;
  turnoFechado?: number | null;
  linhas?: { turno: number; vh?: number | string | null; vm?: number | string | null; gar?: number | string | null }[] | null;
};

/** Mesma regra do quadro de valores do PDF: por hora, só os turnos com valor; fechado, o turno escolhido. */
export function garantiasDaProposta(p: DadosGarantia): GarantiaTurno[] {
  if (p.cobrancaModo === "hora") {
    const todas = p.linhas ?? [];
    const comValor = todas.filter((l) => Number(l.vh) || Number(l.vm));
    return (comValor.length ? comValor : todas.slice(0, 1))
      .map((l) => ({ turno: Number(l.turno), horas: Number(l.gar) || 0 }))
      .filter((g) => g.horas > 0);
  }
  const turno = Number(p.turnoFechado) || 1;
  const horas = garantiaDoTurno(turno);
  return horas > 0 ? [{ turno, horas }] : [];
}

const TURNO_EXTENSO: Record<number, string> = { 1: "1 (UM) TURNO", 2: "2 (DOIS) TURNOS", 3: "3 (TRÊS) TURNOS" };

/** Cláusula 1 do regime: acompanha as garantias preenchidas na proposta. */
export function clausulaGarantiaRegime(garantias: GarantiaTurno[]) {
  const lista = garantias
    .map((g) => `${TURNO_EXTENSO[g.turno] ?? `${g.turno} TURNO(S)`} = ${g.horas.toLocaleString("pt-BR")} HORAS MÍNIMAS/MÊS`)
    .join("; ");
  const base = lista ? `${lista}.` : "CONFORME A GARANTIA INDICADA NO QUADRO DE VALORES.";
  return `1. GARANTIA MÍNIMA POR REGIME: ${base} O VALOR DA GARANTIA MÍNIMA É FIXO E DEVIDO INTEGRALMENTE, INDEPENDENTEMENTE DA UTILIZAÇÃO EFETIVA DO EQUIPAMENTO.`;
}

const INICIO_GARANTIA = "1. GARANTIA MÍNIMA POR REGIME";

/** Frases padrão do regime de turnos, com a cláusula 1 montada pelas garantias da proposta. */
export const regimeTurnosFrases = (garantias: GarantiaTurno[] = []) => [clausulaGarantiaRegime(garantias), ...REGIME_TURNOS_RESTANTE];

const REGIME_TURNOS_RESTANTE = [
  "2. DEFINIÇÃO DE TURNO: TURNO É O BLOCO ÚNICO DE JORNADA DIÁRIA DE OPERAÇÃO, DIURNO OU NOTURNO, À ESCOLHA DA CONTRATANTE. A OPERAÇÃO EXCLUSIVAMENTE DIURNA OU EXCLUSIVAMENTE NOTURNA CARACTERIZA 1 (UM) TURNO.",
  "3. CARACTERIZAÇÃO DE 2 (DOIS) TURNOS: A OPERAÇÃO HABITUAL DO EQUIPAMENTO EM AMBOS OS PERÍODOS - DIURNO E NOTURNO - CARACTERIZA REGIME DE 2 (DOIS) TURNOS, INDEPENDENTEMENTE DO TOTAL DE HORAS DO HORÍMETRO. CONSTATADA A OPERAÇÃO EM 2 (DOIS) TURNOS, A GARANTIA MÍNIMA DAQUELE MÊS PASSA AUTOMATICAMENTE A SER A DO REGIME DE 2 (DOIS) TURNOS, SEM NECESSIDADE DE ADITIVO.",
  "4. TOLERÂNCIA: OPERAÇÕES PONTUAIS E NÃO HABITUAIS FORA DO TURNO CONTRATADO, PARA CONCLUSÃO DE SERVIÇO OU EMERGÊNCIA, NÃO CARACTERIZAM MUDANÇA DE REGIME.",
  "5. HORAS EXCEDENTES: AS HORAS TRABALHADAS ACIMA DA GARANTIA MÍNIMA APLICÁVEL AO MÊS SERÃO FATURADAS AO VALOR DA HORA DESTA PROPOSTA. HORAS NÃO UTILIZADAS NÃO SÃO ACUMULÁVEIS E NÃO GERAM CRÉDITO OU RESTITUIÇÃO.",
  "6. MEDIÇÃO MENSAL: APURADA PELA LEITURA DO HORÍMETRO DE CADA EQUIPAMENTO, INFORMADA PELA CONTRATANTE ATÉ O ÚLTIMO DIA DE CADA CICLO DE MEDIÇÃO, ACOMPANHADA DE REGISTRO FOTOGRÁFICO DO HORÍMETRO.",
  "7. COMPROVAÇÃO DO REGIME: O REGIME DE OPERAÇÃO (DIURNO, NOTURNO OU AMBOS) SERÁ APURADO PELOS RELATÓRIOS DO SISTEMA DE RASTREAMENTO/MONITORAMENTO INSTALADO NO EQUIPAMENTO, QUE FAZEM PROVA SUFICIENTE PARA TODOS OS EFEITOS, INDEPENDENTEMENTE DE QUALQUER OUTRO DOCUMENTO. EM CASO DE DIVERGÊNCIA COM A MEDIÇÃO INFORMADA PELA CONTRATANTE, PREVALECEM OS RELATÓRIOS DE RASTREAMENTO.",
  "8. RASTREADOR: A CONTRATANTE DECLARA CIÊNCIA DE QUE O EQUIPAMENTO POSSUI SISTEMA DE RASTREAMENTO/MONITORAMENTO INSTALADO, VEDADA SUA REMOÇÃO, DESLIGAMENTO OU VIOLAÇÃO. A INOPERÂNCIA DO RASTREADOR POR ATO DA CONTRATANTE, OU A INOPERÂNCIA/ADULTERAÇÃO DO HORÍMETRO, IMPLICA PRESUNÇÃO DE OPERAÇÃO EM 2 (DOIS) TURNOS E ADOÇÃO DA CARGA HORÁRIA MÁXIMA NO PERÍODO SEM REGISTRO.",
  "9. PARALISAÇÃO E DESCONTO POR INDISPONIBILIDADE: EM CASO DE PARALISAÇÃO DO EQUIPAMENTO POR DEFEITO TÉCNICO, A CONTRATANTE DEVERÁ COMUNICAR IMEDIATAMENTE A CONTRATADA, REGISTRANDO O HORÁRIO DA OCORRÊNCIA. EVENTUAL DESCONTO NA MEDIÇÃO SERÁ CALCULADO COM BASE NO PERÍODO EFETIVO DE PARALISAÇÃO, CONTADO A PARTIR DO HORÁRIO DA COMUNICAÇÃO FORMAL ATÉ O HORÁRIO DE EFETIVA NORMALIZAÇÃO DO EQUIPAMENTO PELA CONTRATADA. NÃO HAVENDO COMUNICAÇÃO FORMAL DO HORÁRIO DE PARALISAÇÃO, PREVALECERÁ, PARA FINS DE CÁLCULO DO DESCONTO, O HORÁRIO DE ATENDIMENTO REGISTRADO PELA CONTRATADA.",
];

/** Versão sem garantias preenchidas (cláusula 1 genérica). */
export const REGIME_TURNOS_FRASES = regimeTurnosFrases();

/** Condições que acompanham o seguro (cada uma pode ser incluída ou não). */
export const SEGURO_CONDICOES_FRASES = [
  "OS RISCOS INDICADOS COMO (NÃO), QUANDO OCORRIDOS, SERÃO REPARADOS ÀS EXPENSAS EXCLUSIVAS DA CONTRATANTE, INDEPENDENTEMENTE DE CULPA.",
  "A DIFERENÇA ENTRE O VALOR INDENIZADO PELA APÓLICE E O VALOR DE REPOSIÇÃO DO EQUIPAMENTO É DE RESPONSABILIDADE DA CONTRATANTE.",
  "EM CASO DE SINISTRO COBERTO, A FRANQUIA DA APÓLICE É DE RESPONSABILIDADE DA CONTRATANTE.",
  "EM CASO DE PERDA TOTAL OU SINISTRO NÃO COBERTO, A CONTRATANTE INDENIZARÁ A CONTRATADA PELO VALOR DE REPOSIÇÃO DO EQUIPAMENTO, ACRESCIDO DOS VALORES DO PERÍODO REMANESCENTE DO CONTRATO. A PARALISAÇÃO POR SINISTRO NÃO SUSPENDE NEM REDUZ O VALOR MENSAL.",
];

/** Frases do grupo: a lista personalizada da proposta, se existir, ou a padrão do sistema. */
export function frasesDoGrupo(
  grupo: keyof FrasesPersonalizadas,
  personalizadas?: FrasesPersonalizadas | null,
  garantias: GarantiaTurno[] = [],
): string[] {
  const padrao = grupo === "regime" ? regimeTurnosFrases(garantias) : SEGURO_CONDICOES_FRASES;
  const lista = personalizadas?.[grupo];
  return Array.isArray(lista) ? lista.filter((f) => typeof f === "string" && f.trim()) : padrao;
}

/** Quebra um texto em frases/itens (uma por linha), sem linhas vazias. */
export const linhasDoTexto = (texto?: string | null) =>
  String(texto ?? "").split(/\r?\n/).map((linha) => linha.trim()).filter(Boolean);

/** Remove as frases que o usuário desmarcou na proposta. */
export const filtrarFrases = (frases: string[], excluidas?: string[] | null) => {
  const fora = new Set((excluidas ?? []).map((f) => f.trim()));
  // a cláusula da garantia muda com os valores preenchidos: a exclusão vale pelo começo dela
  const garantiaExcluida = [...fora].some((f) => f.startsWith(INICIO_GARANTIA));
  return frases.filter((frase) => !fora.has(frase.trim()) && !(garantiaExcluida && frase.startsWith(INICIO_GARANTIA)));
};

/** Título do PDF: "PROPOSTA Nº 00012 — CAMINHÃO PIPA". */
export function tituloProposta(proposta: { numero?: string | null; veiculo?: string | null; modelo?: string | null }) {
  const numero = String(proposta.numero ?? "").match(/(\d+)\s*$/)?.[1] ?? "";
  const descricao = String(proposta.veiculo ?? "").trim() || String(proposta.modelo ?? "").trim();
  return [`PROPOSTA${numero ? ` Nº ${numero}` : ""}`, descricao.toUpperCase()].filter(Boolean).join(" — ");
}
