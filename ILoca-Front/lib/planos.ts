/**
 * Plano da empresa no navegador. Quem decide o que cada plano inclui é o servidor (FuncaoPlano, no back-end): o login
 * devolve as funções BLOQUEADAS e aqui só se sabe qual tela pertence a qual função.
 *
 * Usado também pelo proxy.ts: não importe nada de navegador ou de React neste arquivo.
 */

/** Tela -> funções que a abrem (basta uma). Tela fora da lista não depende de plano. */
const FUNCOES_DA_TELA: Record<string, string[]> = {
  "/pendencias": ["gestao_vista"],
  "/dashboard": ["dashboard"],
  "/contas-pagar": ["contas_pagar"],
  "/contas-receber": ["contas_receber"],
  "/contas-vencidas": ["contas_vencer"],
  "/fluxo": ["fluxo_caixa"],
  "/contas-bancarias": ["contas_bancarias"],
  "/prejuizos": ["inadimplencia"],
  "/corretores": ["corretores"],
  "/seguro": ["seguros"],
  "/clientes": ["clientes"],
  "/parceiros": ["parceiros"],
  "/fornecedores": ["fornecedores"],
  "/proposta": ["propostas"],
  "/contratos": ["contratos"],
  "/mobilizacao": ["mobilizacao"],
  "/medicoes": ["medicoes_frota", "medicoes_parceiros"],
  "/nf-e": ["nfe"],
  "/frota": ["frota"],
  "/manutencao": ["os_corretiva", "os_plano", "os_pneus", "os_despesas"],
  "/mecanico": ["mecanico_ia"],
  "/acomp-revisao": ["revisao_frota", "revisao_terceiros"],
  "/ajuda-motoristas": ["ajuda_motoristas"],
  "/venda-avaria": ["vendas_avarias"],
  "/estoque": ["almoxarifado"],
  "/pneus": ["pneus"],
  "/lista-compras": ["lista_compras"],
  "/relatorios": ["relatorios_financeiros", "resultado_veiculo", "historico_veiculo", "relatorios_estoque"],
  "/consultas": ["consultas"],
  "/consultas-debitos": ["consultas"],
  "/consultas-pedagios": ["consultas"],
  "/checklist": ["checklists"],
  "/auditoria": ["auditoria"],
};

/** Tela para onde vai quem abre um módulo fora do plano. */
export const TELA_BLOQUEADA = "/modulo-bloqueado";

const lista = (valor: unknown): string[] => (Array.isArray(valor) ? valor.map(String) : []);

/** O plano da empresa deixa de fora a tela deste endereço? */
export function telaForaDoPlano(pathname: string, bloqueios: unknown) {
  const fora = lista(bloqueios);
  if (fora.length === 0) return false;
  let caminho = pathname;
  try {
    caminho = decodeURIComponent(pathname);
  } catch {
    /* endereço malformado: segue como veio */
  }
  const funcoes = FUNCOES_DA_TELA[`/${caminho.split("/").filter(Boolean)[0] ?? ""}`];
  return funcoes !== undefined && funcoes.every((f) => fora.includes(f));
}

export const planoTemFuncao = (bloqueios: unknown, funcao: string) => !lista(bloqueios).includes(funcao);

/** Recusa do servidor por plano. Ao carregar listas não é avisada: telas liberadas buscam dados de outros módulos. */
export const recusadoPeloPlano = (mensagem: string) => /plano da empresa não inclui/i.test(mensagem);
