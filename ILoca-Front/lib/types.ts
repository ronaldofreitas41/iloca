import type { TIPO_HORA, TIPO_MENSAL } from "@/components/modules/medicoes";
import type jsPDF from "jspdf";
import type * as React from "react";
import type { ComponentType, ReactNode } from "react";

import { LayoutDashboard } from "lucide-react";

export interface NavItem {
  /** Só administradores veem e acessam (não aparece na tela de permissões). */
  somenteAdmin?: boolean;
  /** Segundo atalho para uma tela que já está em outro grupo (não duplica a permissão). */
  atalho?: boolean;
  href: string;
  label: string;
  resource?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export interface Usuario {
  id: string;
  nome: string;
  login: string;
  perfil: string;
  empresaId?: number | null;
  bloqueios?: string[];
  chavesBloqueadas?: string[];
}

export interface ApiResponse {
  data?: any;
  error?: string;
  configured?: boolean;
}

interface ContasPagarResponse {
  data?: ContaPagar[];
  error?: string;
  configured?: boolean;
}
export interface Booking {
  id: string;
  client: string;
  vehicle: string;
  date: string;
  status: string;
}

export interface ContaPagar {
  id: string | number;
  descricao?: string | null;
  fornecedor?: string | null;
  vencimento?: string | null;
  valor?: number | string;
  status?: string | null;
  tipo?: string | null;
}

export interface Despesa {
  id: string;
  descricao: string;
  categoria: string;
  fornecedor: string;
  data_competencia: string;
  data_vencimento: string;
  data_pagamento: string | null;
  valor: string;
  status_disp: "pago" | "pendente" | string;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
  conta_banco_id: string | null;
  conta_banco: string | null;
  placa: string | null;
  rateio?: { placa: string; valor: number }[] | null;
  antigo: boolean;
  num_desp: string | null;
  valor_pago?: string | number | null;
  medicao_id?: string | null;
  grupo_parcela?: string | null;
  parcela_num?: number | null;
  parcela_total?: number | null;
  origem?: string | null;
}

export type Permissoes = Record<string, boolean>;

export interface Usuario {
  id: string;
  nome: string;
  login: string;
  senha?: string;
  perfil: string;
  permissoes: Permissoes | string | null;
  ativo: boolean;
  ultimo_acesso?: string | null;
  criado_em?: string | null;
  codigo_acesso?: string | null;
}

export interface Cliente {
  id: string | number;
  nome: string;
  cpf_cnpj: string;
  email: string;
  telefone: string;
  endereco: string;
  cidade: string;
  estado: string;
  cep: string;
  observacoes: string | null;
  obra: string;
}

export interface Ajuda_Motorista {
  ativo?: boolean;
  id: string;
  numero?: string | null;
  empresa: string;
  motorista: string;
  telefone: string;
  valor: number;
  data: string;
  agencia: string;
  conta: string;
  forma_pagamento: string;
  pix: string;
  observacoes: string | null;
  placa: string;
  recorrente: boolean;
  confirma_user: string;
  meses_tratados?: string | null;
  despesa_id: string;
  /** "motorista" ou "corretor": cada um tem a sua permissão */
  tipo?: "motorista" | "corretor";
  /** false: o usuário não pode ver valor, telefone e dados de pagamento deste corretor (vêm vazios) */
  valores_visiveis?: boolean;
}

export interface ContasBancarias {
  id: string;
  banco: string;
  nome: string;
  conta: string;
  tipo: string;
  saldo: number;
  saldo_polpanca: number;
  fluxo: boolean;
  agencia: string;
}

export interface Equipamento {
  id: string | number;
  placa?: string;
  frota?: string;
  tipo?: string;
  marca?: string;
  modelo?: string;
  ano?: string;
  renavam?: string;
  chassi?: string;
  km_atual?: number;
  horimetro?: number;
  status?: string;
  observacoes?: string | null;
  criado_em?: string;
  atualizado_em?: string;
  crv?: string;
  estado?: string;
  dt_km_atual?: string;
  prorietario?: string;
  crlv?: string;
  valor_aquisição?: number;
  data_aquisicao?: string;
  situacao_financeira?: string;
  quantidade_parcelas?: string;
  tipo_parcela?: string;
  valor_parcela?: number;
  parcelas_pagas?: string;
  data_primeira_parcela?: string;
  banco_financiamento?: string;
  data_levantamento?: string;
  valor_quitacao_atual?: number;
  valor_atualizado?: number;
  desvalorizacao_anual?: string;
  possui_implemento?: boolean | number;
  tipo_implemento?: string;
  marca_implemento?: string;
  modelo_implemento?: string;
  valor_implemento?: number;
  data_compra_implemento?: string;
  obs_implemento?: string;
  vencimento_licenca_antt?: string;
  cronotacografo_venc?: string;
  seguro_id?: string;
}

export interface Seguro {
  id: string;
  seguradora: string;
  apolice: string;
  data_inicio: string;
  data_fim: string;
  valor: number | null;
  franquia: number | null;
  status: string;
  obs: string;
}

export interface VendaItem {
  id: string;
  desc: string;
  qtd: number;
  val: number;
  tipo: string;
  fonte: string;
}

export interface Venda {
  id: string;
  numero: string;
  cliente: string;
  data: string;
  documento?: string;
  tipo_documento?: string;
  contato?: string;
  pagamento?: string;
  observacoes?: string;
  items: VendaItem[];
  sub_total: number;
  desconto: number;
  total: number;
  status: "pendente" | "pago" | "cancelado";
  faturada: boolean;
  vencimento?: string;
  avaria: boolean;
  em_medicao: boolean;
  sinal_medicao?: "+" | "-";
  placa_medicao?: string;
  criado_em?: string;
  atualizado_em?: string;
}

export interface Funcionario {
  id: number 
  nome: string;
  cpf?: string 
  rg?: string 
  cnh?: string 
  cnh_validade?: string 
  endereco?: string 
  cargo?: string 
  telefone?: string 
  nascimento?: string 
  emergencia_nome?: string 
  emergencia_tel?: string 
  clt_num?: string 
  pis?: string 
  admissao?: string 
  salario: number 
  beneficio: number 
  seguro_valor: number 
  seguro_vig?: string 
  seguro_seguradora?: string 
  fotos?: unknown;
  arqs?: unknown;
  observacao?: string 
}

export interface Estoque {
  id?: number | string;
  codigo: string;
  descricao: string;
  categoria: string;
  unidade: string;
  quantidade: number;
  estoque_minimo: number;
  custo_unitario: number;
  localizacao: string;
  ativo: boolean;
  tabela_venda: string;
  /** margem de venda (%) */
  margem: number;
  margem_perda: number;
  nf_num: string;
  /** "venda", "uso" (interno) ou "ambos". */
  finalidade?: string | null;
}

export interface ItemNotaFiscal {
  id: string;
  descicao: string; // Mantido exatamente como no payload
  quantidade: number;
  valor: number;
}

export interface NotaFiscalEntrada {
  id: string;
  numero_nf: string;
  data_emissao: string;
  fornecedor: string;
  cnpj: string;
  items: ItemNotaFiscal[];
  valor: number;
  vencimento: string;
  contas_pagar: boolean;
  status: "pendente" | "pago" | "cancelado" | string;
  observacao: string;
}

export interface Pneu {
  id: string;
  numero: string;
  marca: string;
  modelo: string;
  medida: string;
  dot: string;
  condicao: string;
  valor: string;
  data: string;
  observacao: string | null;
  status: string;
  local: string;
  reformadora: string | null;
  data_saida: string | null;
  previsao_retorno: string | null;
  saiu_reforma: boolean;
}

export interface ChecklistItem {
  id: string;
  checklist_id: string;
  texto: string;
  created_at?: string;
}

export interface Checklist {
  id: string;
  nome: string;
  categoria: string;
  created_at?: string;
  items?: ChecklistItem[]; // Opcional, útil caso você traga os itens junto com o checklist (Join/Relacionamento)
}

export interface Medicao {
  id: string;
  placas: Array<string | { placa: string; valor: number; valor_calculado?: number }>;
  tipoCobranca: string;
  valor: number;
  terceiro: boolean;
  valor_terceiro?: number;
  vendas_avarias?: Venda[];
  horas_extras?: number;
  valor_horas_extras?: number;
  data_medicao: string;
  parceiro?: string;
  observacoes?: string;
  status: "aguardando" | "aprovado" | "cancelado" | string;
  periodo: string;
  numero?: string | null;
  modalidade?: "frota" | "parceria" | string;
  papel?: "contratante" | "parceiro" | string;
  medicao_principal_id?: string | null;
  data_vencimento?: string | null;
  desconto_percentual?: number | string | null;
  corretor_nome?: string | null;
  corretor_valor?: number | string | null;
  valor_excedente?: number | string | null;
  conta_recebimento_id?: string;
  obs_internas?: string;
  cliente: string;
}

export interface ContaReceber {
  id: string;
  contrato_id?: string | null;
  cliente?: string | null;
  competencia?: string | null;
  valor_total?: number | string | null;
  status: "pendente" | "pago" | "cancelado" | string;
  observacoes?: string | null;
  data_emissao?: string | null;
  criado_em?: string | null;
  atualizado_em?: string | null;
  numero?: string | null;
  data_vencimento?: string | null;
  vencimento_original?: string | null;
  data_recebimento?: string | null;
  conta_banco_id?: string | null;
  medicao_id?: string | null;
  prejuizo_id?: string | null;
  venda_id?: string | null;
}

export interface Parceiro {
id: string;
nome: string;
cnpj: string;
email: string;
telefone: string;
endereco: string;
cidade: string;
estado: string;
cep: string;
observacoes: string;
pix: string;
formas_compra?: string | null;
empresa_cadastrada?: boolean | null;
banco?: string | null;
agencia?: string | null;
conta?: string | null;
tipo_conta?: string | null;
titular?: string | null;
documento_titular?: string | null;
tipo_cadastro?: string | null;
}

export interface LinhaTurno {
  turno: number;
  vh: number;
  gar: number;
  vm: number;
}

export interface Proposta {
  id: string;
  empresaId?: string;
  data: string;
  validade: string;
  contratante: string;
  obra: string;
  veiculo: string;
  modelo: string;
  ano: string;
  qtd?: number;
  cobrancaModo?: string;
  turnoFechado?: number;
  valorFechado?: number;
  km: string | number;
  horimetro: string | number;
  mostrarKmHr: boolean;
  linhas: LinhaTurno[];
  franquia: string;
  obs?: string;
  mobilTipo: string;
  mobilValor: number;
  desmobilValor?: number;
  /** observação da área de Mobilização / Desmobilização */
  mobilObs?: string | null;
  /** placa do equipamento oferecido (opcional) */
  placa?: string | null;
  duracao: string;
  tempoLocacao: number;
  multaTipo: string;
  fidelidade?: number;
  multaPct?: number;
  resp: string;
  seguro: string;
  ciclo: string;
  pagamento: string;
  criadoEm: string;
  criadoPor: string;
  numero: string;
  email?: string;
  empresaLogo?: string | null;
  empresaEmitente?: {
    nome?: string | null;
    razao_social?: string | null;
    cpf?: string | null;
    cnpj?: string | null;
    inscricao_estadual?: string | null;
    telefone?: string | null;
    email?: string | null;
    endereco?: string | null;
    cidade?: string | null;
    estado?: string | null;
    cep?: string | null;
    cor_primaria?: string | null;
    cor_secundaria?: string | null;
    cor_texto_rodape?: string | null;
  } | null;
  fotos?: string[];
  aprovada?: boolean;
  ctAssinado?: boolean;
  equipsExtra?: any[];
  temSeguro?: string;
  manutTipo?: string;
  incluirTurnos?: boolean;
  emitente:string;
  emitenteCnpj?: string;
  emitenteCidade?: string;
  /** Frases (cláusulas, itens de seguro, responsabilidades) desmarcadas, que não saem no PDF. */
  frasesExcluidas?: string[];
  /** Listas de frases fixas editadas/ampliadas nesta proposta (regime de turnos e condições do seguro). */
  frasesPersonalizadas?: { regime?: string[]; seguro?: string[] } | null;
  /** Texto da cláusula de prazo editado nesta proposta (vazio = usa o texto padrão calculado). */
  clausula?: string | null;
}

export interface Lancamento {
    id: string; 
    desc: string; 
    qtd: number; 
    val: number; 
    tipo: string; 
    fonte: string; 
}

export interface Foto {
    id: string; 
    src: string; 
}

export interface Manutencao {
    id: string; 
    osNum: string; 
    finStatus: string; 
    eqId: string; 
    eqLbl: string; 
    placa: string; 
    tipo: string; 
    en: string; 
    sa: string; 
    km: string; 
    hr: string; 
    pkm: string; 
    phr: string; 
    custo: string; 
    status: string; 
    resp: string; 
    ob: string; 
    lancs: Lancamento[]; 
    checklist: any[]; 
    fotos: Foto[]; 
}

export type ManutencaoApi = {
  id: string;
  osNum?: string | null;
  finStatus?: string | null;
  eqId?: string | null;
  eqLbl?: string | null;
  placa?: string | null;
  tipo?: string | null;
  en?: string | null;
  sa?: string | null;
  km?: string | number | null;
  hr?: string | number | null;
  pkm?: string | number | null;
  phr?: string | number | null;
  custo?: string | null;
  status?: string | null;
  resp?: string | null;
  ob?: string | null;
  lancs?: unknown;
  checklist?: unknown;
  fotos?: unknown;
  pneus?: unknown;
};

export type Mobilizacao = {
  id: string | number;
  equipamento_id?: string | number | null;
  contrato_id?: string | number | null;
  contratante?: string | null;
  tipo?: string | null;
  tipo_equipamento?: string | null;
  placa?: string | null;
  data?: string | null;
  data_chegada?: string | null;
  local_origem?: string | null;
  local_destino?: string | null;
  marca_modelo?: string | null;
  ano?: string | null;
  km?: string | number | null;
  horimetro?: string | number | null;
  responsavel?: string | null;
  observacoes?: string | null;
  pneus_por_eixo?: Record<string, any> | null;
  estepe?: string | null;
  checklist_id?: string | null;
  /** Vários checklists na mesma mobilização, cada um com seus itens marcáveis. */
  checklists?: Array<{ id: string; nome: string; itens: Array<{ nome: string; checked: boolean }> }> | null;
  fotos?: Record<string, string[]> | null;
  status?: string | null;
  ciclo?: string | null;
  cliente?: string | null;
  codigo?: string | null;
};

// ---------- app/api/[...path]/route.ts ----------

export type ContextoProxy = { params: Promise<{ path: string[] }> };

// ---------- app/login/page.tsx ----------

export interface LoginResponse {
  token?: string;
  error?: string;
  usuario?: UsuarioApi;
}

// ---------- components/layout/sidebar.tsx ----------

export interface UsuarioSidebar {
  id: string;
  nome: string;
  login: string;
  perfil: string;
  empresaId?: number | null;
  permissoes?: Record<string, boolean> | string[] | string | null;
  bloqueios?: string[];
}

export interface SidebarProps {
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  onClose?: () => void;
}

export interface NavItemSidebar {
  href: string;
  label: string;
  resource?: string;
  somenteAdmin?: boolean;
  icon: ComponentType<{ className?: string }>;
}

export interface NavGroup {
  label: string;
  solo?: boolean;
  items: NavItemSidebar[];
}

// ---------- components/modules/acomp-revisao.tsx ----------

export type EquipamentoRevisao = {
  id: string | number;
  placa?: string | null;
  tipo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  km_atual?: number | string | null;
  horimetro?: number | string | null;
};

export type ManutencaoRevisao = {
  id: string;
  osNum?: string | null;
  eqId?: string | null;
  placa?: string | null;
  tipo?: string | null;
  en?: string | null;
  km?: string | number | null;
  hr?: string | number | null;
};

export type Revisao = {
  id: string | number;
  equipamento_id?: string | number | null;
  km_atual?: string | number | null;
  km_proxima?: string | number | null;
  horas_atual?: string | number | null;
  horas_proxima?: string | number | null;
  data_realizacao?: string | null;
  status?: string | null;
  observacoes?: string | null;
};

export type RevisaoForm = {
  equipamentoId: string;
  placaManual: string;
  dataContato: string;
  contato: string;
  telefone: string;
  telefone2: string;
  responsavel: string;
  telefoneResp: string;
  ultimaRevisaoKm: string;
  ultimaRevisaoHr: string;
  intervaloKm: string;
  intervaloHr: string;
  kmAtual: string;
  hrAtual: string;
  observacoes: string;
};

// ---------- components/modules/ajuda-motorista.tsx ----------

export type OcorrenciaPendente = {
  ajudaId: string;
  mes: string;
  vencimento: string;
  diasParaVencer: number;
  motorista?: string | null;
  empresa?: string | null;
  placa?: string | null;
  /** nulo quando o usuário não pode ver os valores do corretor */
  valor: number | null;
  tipo?: "motorista" | "corretor";
};

// ---------- components/modules/auditoria.tsx ----------

export type RegistroAuditoria = {
  id: string;
  usuario_nome?: string | null;
  acao?: string | null;
  modulo?: string | null;
  registro_id?: string | number | null;
  descricao?: string | null;
  ip?: string | null;
  criado_em: string;
};

export type RespostaAuditoria = {
  data: RegistroAuditoria[];
  total: number;
  pagina: number;
  limite: number;
  filtros: { usuarios: string[]; modulos: string[]; acoes: string[] };
};

// ---------- components/modules/checklist.tsx ----------

export type ChecklistModel = {
  id: string;
  nome: string;
  categoria: string;
};

export type ChecklistItemTela = {
  id: string;
  checklist_id: string;
  texto: string;
};

// ---------- components/modules/contas-receber.tsx ----------

export type AcaoContaReceber = "receber" | "remarcar" | "atrasado" | "retornar_medicao" | "estornar";

// ---------- components/modules/contas-vencidas.tsx ----------

export type ContaPagarVencida = { id: string; numero?: string | null; descricao?: string | null; categoria?: string | null; fornecedor?: string | null; placa?: string | null; vencimento?: string | null; valor?: string | number | null; diasAtraso: number };

export type ContaReceberVencida = { id: string; numero?: string | null; cliente?: string | null; descricao?: string | null; status?: string | null; vencimento?: string | null; valor?: string | number | null; diasAtraso: number };

export type DadosContasVencidas = { pagar: ContaPagarVencida[]; receber: ContaReceberVencida[]; acesso: { pagar: boolean; receber: boolean } };

// ---------- components/modules/contratos.tsx ----------

export type EquipamentoContrato = { equipamento_id?: string | null; origem?: string; placa?: string | null; modelo?: string | null; tipo?: string | null; valor?: string | number | null; horas?: string | number | null; horas_consumidas?: number; cobranca?: string | null; valor_hora?: string | number | null; turno?: number | null };

export type Contrato = {
  id: string;
  numero?: string | null;
  proposta_numero?: string | null;
  contratante?: string | null;
  obra?: string | null;
  valor?: string | number | null;
  data_inicio?: string | null;
  data_fim?: string | null;
  ciclo_medicao?: string | null;
  status?: string | null;
  observacoes?: string | null;
  aprovado_por?: string | null;
  aprovado_em?: string | null;
  vencido: boolean;
  pendencias: string[];
  equipamentos: EquipamentoContrato[];
};

export type LinhaProposta = { turno: number; vh?: number | string; gar?: number | string; vm?: number | string };

export type PropostaCobranca = { numero?: string; cobrancaModo?: string; turnoFechado?: number; valorFechado?: number | string; linhas?: LinhaProposta[]; pagamento?: string };

export type FrotaContrato = { id: string | number; placa?: string | null; tipo?: string | null; marca?: string | null; modelo?: string | null };

export type ContratoForm = { contratante: string; obra: string; valor: string; data_inicio: string; data_fim: string; ciclo_medicao: string; observacoes: string; equipamentos: EquipamentoContrato[] };

// ---------- components/modules/empresas.tsx ----------

/**
 * Empresas = clientes do sistema (tenants). Tela exclusiva do SUPER_ADMIN:
 * cadastra a empresa e cria o primeiro ADMIN dela; o ADMIN cuida do resto (usuários, permissões).
 */
export type EmpresaCadastro = {
  id: number;
  nome: string;
  razao_social?: string | null;
  cnpj?: string | null;
  telefone?: string | null;
  email?: string | null;
  cidade?: string | null;
  estado?: string | null;
  ativo?: boolean | null;
  max_usuarios?: number | null;
  total_usuarios?: number | null;
  data_vencimento?: string | null;
  tipo_vencimento?: string | null;
  plano?: string | null;
  plano_funcoes?: string[] | null;
  plano_personalizado?: boolean;
};

export type PlanoCatalogo = {
  id: string;
  nome: string;
  usuarios_inclusos: number | null;
  funcoes: string[];
  /** Criado pelo SUPER_ADMIN (os demais são os planos padrão, fixos). */
  personalizado: boolean;
  /** Quantas empresas estão no plano. */
  empresas: number;
};
/** GET /api/empresas/planos */
export type PlanosCatalogo = {
  planos: PlanoCatalogo[];
  funcoes: { id: string; nome: string; grupo: string; disponivel: boolean }[];
};

export type EmpresaForm = {
  nome: string;
  razao_social: string;
  cnpj: string;
  telefone: string;
  email: string;
  cidade: string;
  estado: string;
  ativo: boolean;
  max_usuarios: string;
  data_vencimento: string;
  tipo_vencimento: string;
  plano: string;
  plano_funcoes: string[];
};

export type AdminForm = { nome: string; login: string; senha: string };

export type UsuarioEmpresa = { id: number; nome: string; login: string; perfil?: string | null; ativo?: boolean | null; ultimo_acesso?: string | null; criado_em?: string | null };

// ---------- components/modules/equipamentos.tsx ----------

export type EmpresaEquipamento = { id: string | number; nome: string; razao_social?: string | null; tipo?: string | null; ativo?: boolean | null };

export type Implemento = {
  id: string | number;
  numero?: string | null;
  equipamento_id?: string | number | null;
  placa?: string | null;
  marca?: string | null;
  modelo?: string | null;
  ano?: string | null;
  niev?: string | null;
  descricao?: string | null;
  situacao_financeira?: string | null;
  modalidade_financiamento?: string | null;
  banco_financiamento?: string | null;
  tipo_parcela?: string | null;
  quantidade_parcelas?: number | null;
  financiamento_gerado?: boolean;
  valor_aquisicao?: number | string | null;
  data_aquisicao?: string | null;
  valor_entrada?: number | string | null;
};

export type EquipamentoApi = Equipamento & {
  empresa_emitente_id?: string | number | null;
  valor_aquisi__o?: number | string | null;
  valor_entrada?: number | string | null;
  modalidade_financiamento?: string | null;
  inmetro_venc?: string | null;
  outros_nome?: string | null;
  outros_venc?: string | null;
  financiamento_gerado?: boolean;
};

export type FormVeiculo = {
  empresa_emitente_id: string;
  placa: string;
  serie: string;
  frota: string;
  tipo: string;
  marca: string;
  modelo: string;
  ano: string;
  renavam: string;
  chassi: string;
  km_atual: string;
  horimetro: string;
  status: string;
  valor_aquisi__o: string;
  data_aquisicao: string;
  cronotacografo_venc: string;
  inmetro_venc: string;
  outros_nome: string;
  outros_venc: string;
  observacoes: string;
};

export type FormImplemento = {
  marca: string;
  modelo: string;
  ano: string;
  niev: string;
  descricao: string;
  valor_aquisicao: string;
  data_aquisicao: string;
};

// ---------- components/modules/estoque.tsx ----------

export type MovimentoEstoque = { id: string; tipo: string; quantidade: string | number; saldo_anterior: string | number; saldo_novo: string | number; motivo?: string | null; usuario?: string | null; origem?: string | null; criado_em: string; custo_unitario?: string | number | null; fornecedor?: string | null };

// ---------- components/modules/fluxo.tsx ----------

export type LinhaFluxo = {
  id: string | number;
  numero?: string | null;
  num_desp?: string | null;
  cliente?: string | null;
  descricao?: string | null;
  fornecedor?: string | null;
  valor_total?: number | string | null;
  valor?: number | string | null;
  valor_pago?: number | string | null;
  data_recebimento?: string | null;
  data_pagamento?: string | null;
};

export type FluxoMes = {
  mes: string;
  entradas: LinhaFluxo[];
  saidas: LinhaFluxo[];
  totais: { entradas: number; saidas: number; saldo: number; aPagar: number; aReceber: number };
  anterior: { mes: string; recebido: number; pago: number };
  pagosSemData: { quantidade: number; total: number };
};

// ---------- components/modules/funcrionarios.tsx ----------

export type FuncionarioForm = Omit<Funcionario, "id">;

// ---------- components/modules/lista-compras.tsx ----------

export type ItemCompra = {
  id: number;
  quantidade: number | string;
  descricao: string;
  data?: string | null;
  fornecedor?: string | null;
  vendedor?: string | null;
  telefone?: string | null;
  status: "pendente" | "comprada" | string;
  comprado_em?: string | null;
  comprado_por?: string | null;
};

// ---------- components/modules/manutencoes.tsx ----------

export type EquipamentoManutencao = {
  id: string | number;
  placa?: string | null;
  /** código automático da frota (FRT-000001) */
  frota?: string | null;
  serie?: string | null;
  status?: string | null;
  tipo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  km_atual?: number | string | null;
  horimetro?: number | string | null;
};

export type ManutencaoForm = {
  osNum: string;
  finStatus: string;
  eqId: string;
  eqLbl: string;
  placa: string;
  tipo: string;
  en: string;
  sa: string;
  km: string;
  hr: string;
  pkm: string;
  phr: string;
  custo: string;
  resp: string;
  ob: string;
  status: string;
  lancs: ItemOS[];
  checklist: ChecklistOS[];
  fotos: string[];
  pneus: PneuOS[];
};

export type PneuOS = { pneu_id: string; numero: string };

export type PneuEstoque = {
  id: string;
  numero: string;
  marca?: string | null;
  medida?: string | null;
  condicao?: string | null;
  situacao?: string | null;
};

export type ItemOS = {
  id?: string;
  desc: string;
  tipo: string;
  qtd: number;
  val: number;
  /** Foto da nota (data URL) quando o item foi lançado por ela. */
  foto?: string;
};

export type ChecklistOS = {
  nome: string;
  checked: boolean;
};

export type ModeloChecklist = {
  id: string;
  nome: string;
};

export type ItemChecklistModelo = {
  checklist_id: string;
  texto: string;
};

export type ItemEstoque = {
  id: string | number;
  descricao: string;
  unidade?: string | null;
  quantidade?: number | string | null;
  custo_unitario?: number | string | null;
};

export type AbaManutencao = "geral" | "produtos" | "checklist" | "fotos";

export type CampoBasico = "osNum" | "resp" | "custo" | "km" | "hr" | "pkm" | "phr";

// ---------- components/modules/medicoes.tsx ----------

export type VendaMedicao = {
  id: string;
  numero: string;
  cliente: string;
  total: number | string;
  sinal_medicao?: string | null;
  placa_medicao?: string | null;
};

export type VendaApi = VendaMedicao & { em_medicao: boolean; status?: string | null };

export type MedicaoApi = Omit<Medicao, "placas"> & {
  placas: Array<string | PlacaMedicao>;
  cliente_id?: string | number | null;
  cliente_nome?: string | null;
  obra?: string | null;
  contrato_id?: string | number | null;
  empresa_emitente_id?: string | number | null;
  tipo_cobranca?: string | null;
  dias_mes?: string | number | null;
  valor_terceiro?: string | number | null;
  horas_extras?: string | number | null;
  vendas?: VendaMedicao[] | null;
};

export type ParceiroMedicao = { id: string | number; nome: string };

export type ClienteMedicao = { id: string | number; nome: string };

export type EmpresaMedicao = {
  id: string | number;
  nome: string;
  tipo?: string | null;
  razao_social?: string | null;
  cnpj?: string | null;
  logo?: string | null;
  endereco?: string | null;
  cidade?: string | null;
  estado?: string | null;
  telefone?: string | null;
  email?: string | null;
  cor_primaria?: string | null;
  cor_secundaria?: string | null;
  cor_texto_rodape?: string | null;
};

export type PlacaForm = {
  placa: string;
  valor: string;
  quantidade: string;
  /** Modalidade da placa (só na frota; na parceria vale a do contrato). */
  tipo: string;
  equipamento: string;
  horas_contratadas: string;
};

/** Valores do parceiro para uma placa — separados dos do contratante para não misturar. */
export type PlacaParceiro = {
  incluida: boolean;
  valor: string;
  quantidade: string;
  horas_contratadas: string;
  /** Parceiro desta placa; vazio = usa o parceiro padrão do lançamento. */
  parceiro: string;
};

export type ParceiroForm = {
  chave: string;
  /** Id da medição do parceiro já salva (vazio em parceiro novo). */
  id: string;
  parceiro: string;
  desconto_percentual: string;
  data_vencimento: string;
  valor_excedente: string;
  vendas: VendaMedicao[];
  corretor_nome: string;
  corretor_valor: string;
  observacoes: string;
  placas: Record<string, PlacaParceiro>;
};

export type ContratoOpcao = { equipamentos?: Array<{ placa?: string | null; horas?: string | number | null }>; id: string; numero?: string | null; contratante?: string | null; obra?: string | null; status?: string | null; vencido?: boolean; data_fim?: string | null };

export type FormState = {
  contrato_id: string;
  empresa_emitente_id: string;
  modalidade: "" | "frota" | "parceria";
  cliente_id: string;
  cliente_nome: string;
  obra: string;
  data_medicao: string;
  periodo_inicio: string;
  periodo_fim: string;
  data_vencimento: string;
  tipo_cobranca: "" | typeof TIPO_HORA | typeof TIPO_MENSAL;
  dias_mes: string;
  placas: PlacaForm[];
  valor_excedente: string;
  vendas: VendaMedicao[];
  corretor_nome: string;
  corretor_valor: string;
  observacoes: string;
  obs_internas: string;
  /** Uma medição de parceiro para cada item (podem ser parceiros diferentes, com as mesmas placas). */
  parceiros: ParceiroForm[];
};

// ---------- components/modules/mobilizacoes.tsx ----------

export type MobilizacaoForm = Omit<Mobilizacao, "id">;

// ---------- components/modules/pendencias.tsx ----------

export type AjudaPendente = { ajudaId: string; mes: string; vencimento: string; diasParaVencer: number; motorista?: string | null; empresa?: string | null; placa?: string | null; valor: number | null; tipo?: "motorista" | "corretor" };

export type DocumentoAVencer = { equipamentoId: string; placa?: string | null; documento: string; vencimento: string; diasParaVencer: number };

export type SeguroAVencer = { id: string; seguradora?: string | null; numero_apolice?: string | null; data_fim?: string | null; diasParaVencer: number | null; placas?: string[] | null };

export type PendenciaPneu = { id: string; os_num?: string | null; placa?: string | null };

export type RomaneioPendente = { id: string; numero?: string | null; reformadora?: string | null; previsao_retorno?: string | null };

export type RevisaoVencida = { id: string; placa?: string | null; equipamento?: string | null; tipo?: string | null; faltaKm: number | null; faltaHr: number | null };

export type ContratoAVencer = { id: string; numero?: string | null; contratante?: string | null; obra?: string | null; data_fim?: string | null; diasParaVencer: number | null };

export type MedicaoAGerar = { id: string; numero?: string | null; contratante?: string | null; obra?: string | null; ciclo?: string | null; cicloInicio: string; cicloFim: string; diasAtraso: number };

export type PendenciaManual = { remarcacoes?: number; remarcada_em?: string | null; id: string; titulo: string; descricao?: string | null; vencimento?: string | null; responsavel?: string | null; criado_por?: string | null; criado_em?: string | null; diasParaVencer: number | null; podeExcluir: boolean; tem_foto?: boolean; prioridade?: "alta" | "media" | "baixa" };

export type OsAberta = { id: string; os_num?: string | null; placa?: string | null; tipo?: string | null; entrada: string; diasAberta: number };

export type DadosPendencias = {
  os: OsAberta[];
  manuais: PendenciaManual[];
  medicoesAGerar: MedicaoAGerar[];
  contratos: ContratoAVencer[];
  revisoes: RevisaoVencida[];
  ajudas: AjudaPendente[];
  documentos: DocumentoAVencer[];
  seguros: SeguroAVencer[];
  pneus: PendenciaPneu[];
  romaneios: RomaneioPendente[];
  acesso: Record<string, boolean>;
};

// ---------- components/modules/permissoes.tsx ----------

export type UsuarioPermissao = { id: number; nome: string; login: string; perfil: string; permissoes: string[] };

// ---------- components/modules/pneus.tsx ----------

export interface PneuCadastro {
  id: string;
  codigo?: string | null;
  numero: string;
  marca: string;
  modelo?: string | null;
  medida?: string | null;
  dot?: string | null;
  numero_serie?: string | null;
  condicao: string;
  pct_borracha?: number | null;
  reformas?: number | null;
  valor?: string | null;
  data?: string | null;
  observacao?: string | null;
  situacao: string;
  placa?: string | null;
}

export type PneuForm = {
  numero: string;
  marca: string;
  modelo: string;
  medida: string;
  dot: string;
  numero_serie: string;
  condicao: string;
  pct_borracha: string;
  reformas: string;
  valor: string;
  data: string;
  observacao: string;
};

export type ItemRomaneio = {
  id: string;
  pneu_id: string;
  resultado?: string | null;
  pct_borracha?: number | null;
  valor_reforma?: string | number | null;
  pneu?: PneuCadastro | null;
};

export type RomaneioPneus = {
  id: string;
  numero?: string | null;
  reformadora?: string | null;
  data_saida?: string | null;
  previsao_retorno?: string | null;
  status: string;
  observacoes?: string | null;
  itens: ItemRomaneio[];
};

export type PendenciaReposicao = { id: string; os_num?: string | null; placa?: string | null; pneu_saida_id?: string | null; status: string; criado_em?: string };

export type RetornoItem = { resultado: "" | "reformado" | "recusado"; pct_borracha: string; valor_reforma: string; reformas: string; modelo: string };

export type AbaPneus = "estoque" | "romaneios" | "pendencias";

// ---------- components/modules/prejuizos.tsx ----------

export type Prejuizo = {
  id: string | number;
  numero?: string | null;
  cliente?: string | null;
  descricao?: string | null;
  valor?: number | string | null;
  vencimento_original?: string | null;
  data?: string | null;
  status?: string | null;
  observacoes?: string | null;
  conta_receber_id?: string | null;
};

export type ParcelaPrejuizo = { valor: string; data_vencimento: string };

// ---------- components/modules/propostas.tsx ----------

export type EmpresaOption = {
  id: string | number;
  nome: string;
  tipo?: string | null;
  ativo?: boolean | null;
  cor_primaria?: string | null;
  cor_secundaria?: string | null;
  cor_texto_rodape?: string | null;
  razao_social?: string | null;
  cpf?: string | null;
  cnpj?: string | null;
  inscricao_estadual?: string | null;
  telefone?: string | null;
  email?: string | null;
  endereco?: string | null;
  cidade?: string | null;
  estado?: string | null;
  cep?: string | null;
  logo?: string | null;
};

export type EquipamentoOption = {
  id: string | number;
  placa?: string | null;
  tipo_equipamento?: string;
  tipo?: string | null;
  marca?: string | null;
  modelo?: string | null;
  ano?: string | null;
  km_atual?: string | number | null;
  horimetro?: string | number | null;
};

export type FraseSalva = { id: string; grupo: string; texto: string };

/** Catálogo de frases salvas no banco para reaproveitar (as edições feitas numa proposta nunca alteram o catálogo). */
export type CatalogoFrases = { itens: FraseSalva[]; salvar: (texto: string) => Promise<void>; excluir: (id: string) => Promise<void> };

// ---------- components/modules/relatorios.tsx ----------

export type ColunaRelatorio = { chave: string; rotulo: string; tipo: "texto" | "moeda" | "numero" | "data" };

export type LinhaRelatorio = Record<string, string | number | null>;

export type Relatorio = { titulo: string; colunas: ColunaRelatorio[]; linhas: LinhaRelatorio[]; totais: Record<string, number>; somar: string[] };

export type EmpresaRelatorio = { id: string | number; nome: string };

// ---------- components/modules/rental-dashboard.tsx ----------

export type RegistroPainel = Record<string, unknown>;

export type BookingPainel = { id: string; client: string; vehicle: string; date: string; status: string };

// ---------- components/modules/seguros.tsx ----------

export type SeguroApi = {
  id: string | number;
  numero?: string | null;
  seguradora?: string | null;
  numero_apolice?: string | null;
  data_inicio?: string | null;
  data_fim?: string | null;
  status?: string | null;
  observacoes?: string | null;
  placas?: string[] | null;
};

export type FormSeguro = {
  seguradora: string;
  numero_apolice: string;
  data_inicio: string;
  data_fim: string;
  status: string;
  observacoes: string;
  placas: string[];
};

// ---------- components/modules/usuarios.tsx ----------

/**
 * Usuários da empresa. Só o ADMIN acessa: cria usuários da PRÓPRIA empresa (a empresa vem do login, nunca do formulário)
 * e define o que cada um pode fazer. ADMIN não cria nem altera outro ADMIN.
 */
export type UsuarioItem = {
  id: number;
  nome: string;
  login: string;
  perfil: string;
  permissoes: string[];
  ativo: boolean;
  senha_provisoria?: boolean;
  ultimo_acesso?: string | null;
};

export type PerfilItem = { id: number; nome: string; permissoes: string[] };

export type UsuarioForm = { nome: string; login: string; senha: string; perfil: string; ativo: boolean; permissoes: string[] };

// ---------- components/modules/vendas.tsx ----------

export interface VendaItemTela {
  id: string;
  desc: string;
  qtd: number;
  val: number;
  tipo: string;
  fonte: string;
  pneu_id?: string;
}

export interface PneuVenda {
  id: string;
  codigo: string;
  marca: string;
  medida: string;
  status?: string;
}

export interface ItemEstoqueVenda {
  id: string | number;
  codigo?: string | null;
  descricao?: string | null;
  quantidade?: number | string | null;
  unidade?: string | null;
  custo_unitario?: number | string | null;
  margem?: number | string | null;
  tabela_venda?: number | string | null;
}

export interface VendaTela {
  id: string;
  numero: string;
  cliente: string;
  data: string;
  documento?: string;
  tipo_documento?: string;
  contato?: string;
  pagamento?: string;
  observacoes?: string;
  items: VendaItemTela[];
  sub_total: number;
  desconto: number;
  total: number;
  status: string;
  faturada: boolean;
  vencimento?: string;
  avaria: boolean;
  em_medicao: boolean;
  sinal_medicao?: string;
  placa_medicao?: string;
  fotos?: string[];
}

// ---------- components/ui/action-buttons.tsx ----------

export interface ActionButtonsProps {
  onEdit?: () => void;
  onDelete?: (id: string | number) => Promise<void>;
  onDownloadPDF?: () => void;
  itemId: string | number;
  loading?: boolean;
  deleteLabel?: string;
}

// ---------- components/ui/anexo-fotos.tsx ----------

export type AnexoFotosProps = {
  id: string;
  titulo: string;
  grupo: string;
  previews: string[];
  onAdicionar: (
    grupo: string,
    event: React.ChangeEvent<HTMLInputElement>
  ) => void;
  onRemover: (grupo: string, index: number) => void;
  opcional?: boolean;
};

// ---------- components/ui/chave-pix-input.tsx ----------

export type ChavePixInputProps = {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
};

// ---------- components/ui/consulta-dialog.tsx ----------

export type CampoConsulta = { rotulo: string; valor: ReactNode };

export type SecaoConsulta = { titulo?: string; campos: CampoConsulta[]; tabela?: { colunas: string[]; linhas: ReactNode[][] } };

// ---------- components/ui/conta-bancaria-select.tsx ----------

export type ContaBancaria = { id: string | number; nome?: string | null; banco?: string | null; conta?: string | null };

// ---------- components/ui/financiamento-form.tsx ----------

export type ParcelaForm = { valor: string; data_vencimento: string };

export type FinanciamentoState = {
  situacao_financeira: "Quitado" | "Financiamento" | "Incluso na placa";
  modalidade_financiamento: string;
  banco_financiamento: string;
  entrada: string;
  tipo_parcela: "fixa" | "variavel";
  quantidade_parcelas: string;
  valor_fixo: string;
  primeira_data: string;
  parcelas: ParcelaForm[];
  /** Parcelas já lançadas no Contas a Pagar (não podem ser regeneradas). */
  gerado: boolean;
};

// ---------- components/ui/input-moeda.tsx ----------

export type InputMoedaProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> & {
  /** Valor em reais: número ou texto decimal com ponto (ex.: "1234.5"). Vazio ou 0 mostra o campo vazio. */
  value: string | number | null | undefined
  /** Recebe o valor como texto decimal com ponto e 2 casas (ex.: "1234.50"), ou "" quando zerado. */
  onValueChange: (valor: string) => void
  /** Aceita valor negativo (digite "-" no campo), como saldo de conta. */
  permitirNegativo?: boolean
}

// ---------- components/ui/nome-cadastro-input.tsx ----------

export type FonteCadastro = "clientes" | "parceiros" | "fornecedores" | "funcionarios";

export type NomeCadastroInputProps = {
  value: string;
  onChange: (valor: string) => void;
  fontes: FonteCadastro[];
  id?: string;
  placeholder?: string;
  className?: string;
  /** Texto do aviso quando o nome digitado não está no cadastro. */
  aviso?: string;
};

// ---------- components/ui/permissoes-matriz.tsx ----------

export interface PermissoesMatrizProps {
  /** Todas as chaves que podem ser concedidas (GET /api/perfis/catalogo). */
  catalogo: string[];
  /** Chaves concedidas. */
  valor: string[];
  onChange: (valor: string[]) => void;
  desabilitado?: boolean;
}

// ---------- components/ui/permissoes-toggles.tsx ----------

export interface PermissoesTogglesProps {
  permissoes: Permissoes;
  onChange: (permissoes: Permissoes) => void;
}

// ---------- components/ui/placa-input.tsx ----------

export type PlacaInputProps = {
  id: string;
  value: string;
  options: string[];
  onValueChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  showManualInput?: boolean;
};

// ---------- components/ui/sortable-table.tsx ----------

export type SortDirection = "asc" | "desc";

export type SortValueGetter<T> = (item: T) => unknown;

export type SortOption<T> = {
  label: string;
  key: string;
  getValue: SortValueGetter<T>;
};

// ---------- components/ui/status-select.tsx ----------

export type OpcaoStatus = {
  value: string;
  label: string;
  /** Classes de cor do selo (fundo + texto). */
  cor: string;
};

export type StatusSelectProps = {
  value: string;
  opcoes: OpcaoStatus[];
  /** Deve lançar erro se a troca falhar; o seletor volta ao valor anterior. */
  onChange: (novo: string) => Promise<void>;
  disabled?: boolean;
  className?: string;
};

// ---------- lib/common.ts ----------

export type MetricaCard = {
  label: string;
  valor: number;
  percentual?: number;
  tipo: "positivo" | "negativo" | "neutro";
};

export type RelatorioTab =
  | "financeiro"
  | "receitas"
  | "despesas"
  | "frota"
  | "clientes"
  | "estoque"
  | "os"
  | "contratos"
  | "fluxo-caixa"
  | "contas-pagar"
  | "contas-receber"
  | "resultado-placa"
  | "resultado-geral";

// ---------- lib/delete-authorization-client.ts ----------

export type DeleteAuthorization = {
  senha: string;
};

export type ResolveAuthorization = (authorization: DeleteAuthorization | null) => void;

export type AuthorizationHandler = (resolve: ResolveAuthorization) => void;

// ---------- lib/medicoes.ts ----------

export type PlacaMedicao = {
  placa: string;
  valor: number;
  valor_calculado?: number;
  dias_trabalhados?: number;
  horas_trabalhadas?: number;
  valor_parceiro?: number;
  /** Modalidade da placa; permite misturar hora e mensal numa mesma medição. */
  tipo_cobranca?: string;
  equipamento?: string;
  horas_contratadas?: number;
  /** Parceiro responsável por esta placa (medição de parceiro com vários parceiros em um só lançamento). */
  parceiro?: string;
};

export type VendaAjuste = { total?: unknown; sinal_medicao?: unknown };

// ---------- lib/pdf/cores.ts ----------

export type Rgb = [number, number, number];

// ---------- lib/pdf/entrega.ts ----------

/** "baixar" salva o arquivo na pasta Downloads; "arquivo" devolve o PDF para ser compartilhado (WhatsApp). */
export type EntregaPdf = "baixar" | "arquivo";

// ---------- lib/pdf/marca.ts ----------

/** A tipagem do jsPDF não declara o construtor de GState (transparência), que existe em tempo de execução. */
export type ComGState = jsPDF & { GState: new (parametros: { opacity: number }) => unknown };

// ---------- lib/pdf/orientacao.ts ----------

export type OrientacaoPdf = "landscape" | "portrait";

/** Opções do modal: `fotos` exibe a escolha "gerar com ou sem fotos" (só para documentos que têm fotos). */
export type OpcoesModalPdf = { fotos?: boolean; empresa?: boolean };

export type ResolverOrientacao = (orientacao: OrientacaoPdf | null) => void;

export type OrientacaoHandler = (resolver: ResolverOrientacao, opcoes?: OpcoesModalPdf) => void;

// ---------- lib/pdf/pdfManutencao.ts ----------

export type ManutencaoPDF = {
  id: string;
  osNum?: string | null;
  placa?: string | null;
  tipo?: string | null;
  en?: string | null;
  sa?: string | null;
  km?: string | number | null;
  hr?: string | number | null;
  pkm?: string | number | null;
  phr?: string | number | null;
  custo?: string | null;
  status?: string | null;
  finStatus?: string | null;
  resp?: string | null;
  ob?: string | null;
  eqLbl?: string | null;
  lancs?: unknown;
  checklist?: unknown;
  fotos?: unknown;
};

export type ChecklistEntry = {
  label: string;
  completed: boolean;
};

export type ProductEntry = {
  description: string;
  type: string;
  quantity: string;
  amount: number;
};

export type PhotoEntry = {
  label: string;
  source: string;
};

// ---------- lib/pdf/pdfRomaneio.ts ----------

export type RomaneioPDF = {
  numero?: string | null;
  reformadora?: string | null;
  data_saida?: string | null;
  previsao_retorno?: string | null;
  observacoes?: string | null;
  itens: Array<{
    pneu?: {
      codigo?: string | null;
      numero?: string | null;
      marca?: string | null;
      modelo?: string | null;
      medida?: string | null;
      dot?: string | null;
      condicao?: string | null;
    } | null;
  }>;
};

// ---------- lib/pdf/pdfVenda.ts ----------

export type VendaPDF = {
  id: string;
  numero?: string | null;
  cliente: string;
  data?: string | null;
  contato?: string | null;
  pagamento?: string | null;
  vencimento?: string | null;
  observacoes?: string | null;
  status?: string | null;
  em_medicao?: boolean;
  placa_medicao?: string | null;
  sinal_medicao?: string | null;
  sub_total: number;
  desconto: number;
  total: number;
  items: Array<{ desc: string; qtd: number; val: number; tipo?: string }>;
  fotos?: string[];
};

// ---------- lib/pix.ts ----------

/**
 * Tipos de chave PIX. O tipo não é gravado no banco: a chave é salva já com a máscara do tipo escolhido,
 * e é por ela que o tipo é reconhecido ao reabrir o cadastro.
 */
export type TipoChavePix = "telefone" | "cpf_cnpj" | "email" | "aleatoria";

// ---------- lib/proposta-textos.ts ----------

export type DadosClausulaPrazo = {
  multaTipo?: string | null;
  duracao?: string | number | null;
  fidelidade?: number | string | null;
  multaPct?: number | string | null;
};

/** Listas de frases fixas que a proposta pode personalizar (editar, incluir ou remover itens). */
export type FrasesPersonalizadas = { regime?: string[]; seguro?: string[] };

// ---------- lib/relatorio-pendencias.ts ----------

/** Monta o relatório de Pendências (posição atual) com os mesmos dados da Gestão à vista (`/api/pendencias`). */
export type ItemRelatorio = Record<string, unknown>;

// ---------- lib/sessao.ts ----------

/** Usuário como o back-end devolve no login e em /auth/me. */
export interface UsuarioApi {
  id: number | string;
  empresa_id?: number | null;
  nome: string;
  login: string;
  perfil: string;
  /** Lista de chaves concedidas, ex.: ["clientes", "clientes:editar"]. */
  permissoes?: string[] | Permissoes | string | null;
  senha_provisoria?: boolean;
  plano?: string | null;
  /** Funções fora do plano da empresa. */
  bloqueios?: string[] | null;
  /** Chaves de permissão que essas funções derrubam (valem também para o ADMIN). */
  chaves_bloqueadas?: string[] | null;
}

/** Usuário guardado no sessionStorage (formato que as telas já usam). */
export interface UsuarioSessao {
  id: string;
  nome: string;
  login: string;
  perfil: string;
  empresaId: number | null;
  permissoes: Permissoes;
  senhaProvisoria: boolean;
  plano: string | null;
  bloqueios: string[];
  chavesBloqueadas: string[];
}

// ---------- lib/use-autoria.ts ----------

export type Autoria = {
  registroId: string;
  criadoPor?: string | null;
  criadoEm?: string | null;
  alteradoPor?: string | null;
  alteradoEm?: string | null;
};

// ---------- components/ui/carregamento-provider.tsx ----------

declare global {
  interface RequestInit {
    /** Atualização em segundo plano: não exibe a barra de progresso. */
    semBarra?: boolean;
  }
}

// ---------- components/modules/empresas-grupo.tsx ----------

export type EmpresaGrupoForm = {
  nome: string;
  razao_social: string;
  cpf: string;
  cnpj: string;
  inscricao_estadual: string;
  telefone: string;
  email: string;
  endereco: string;
  cidade: string;
  estado: string;
  cep: string;
  logo: string;
  cor_primaria: string;
  cor_secundaria: string;
  ativo: boolean;
};

/** Empresa do grupo de um cliente: a principal ou uma secundária (propostas e veículos da frota). */
export type EmpresaGrupo = { id: string | number; tipo: "principal" | "secundaria" } & {
  [Campo in keyof EmpresaGrupoForm]?: EmpresaGrupoForm[Campo] | null;
} & { nome: string };

// ---------- components/modules/contas-receber.tsx ----------

export type LancamentoManualForm = {
  tipo: string;
  cliente: string;
  descricao: string;
  valor: string;
  vencimento: string;
  competencia: string;
};
