import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Bot,
  CalendarDays,
  CarFront,
  ChevronDown,
  CircleDollarSign,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Plus,
  Settings2,
  ShieldCheck,
  WalletCards,
  X,
  Receipt,
  BarChart3,
  Database,
  CircleHelp,
  CirclePlay,
  Layers,
  Landmark,
  IdCardLanyard,
  UsersRound,
  ChartLine,
  CircleQuestionMark,
  Truck,
  Wrench,
  Camera,
  Lock,
  Box,
  LibraryBig,
  LoaderPinwheel,
  Siren,
  TriangleAlert,
  Handshake,
  FileText,
  Search,
  Check,
  Building2,
  ShoppingCart,
} from "lucide-react";
import { NavItem, Permissoes } from "./types";

export const navGroups: { label: string; solo?: boolean; items: NavItem[] }[] =
  [
    {
      label: "Visão geral",
      items: [
        {
          label: "Gestão à vista",
          href: "/pendencias",
          resource: "pendencias",
          icon: Siren,
        },
      ],
    },
    {
      label: "Financeiro",
      items: [
        {
          href: "/dashboard",
          label: "Dashboard",
          resource: "dashboard",
          icon: LayoutDashboard,
        },
        {
          href: "/contas-pagar",
          label: "Contas a pagar",
          resource: "contas_pagar",
          icon: Receipt,
        },
        {
          href: "/contas-receber",
          label: "Contas a receber",
          resource: "contas_receber",
          icon: Receipt,
        },
        {
          href: "/contas-vencidas",
          label: "Contas a vencer",
          resource: "contas_vencidas",
          icon: TriangleAlert,
        },
        {
          href: "/fluxo",
          label: "Fluxo de caixa",
          resource: "fluxo",
          icon: Landmark,
        },
        {
          href: "/prejuizos",
          label: "Inadimplências",
          resource: "prejuizos",
          icon: ArrowDownRight,
        },
        {
          href: "/corretores",
          label: "Corretores",
          resource: "corretores",
          icon: CircleQuestionMark,
        },
        { href: "/seguro", label: "Seguro", resource: "seguro", icon: Lock },
        // {
        //   href: "/funcionarios",
        //   label: "Funcionarios",
        //   resource: "funcionarios",
        //   icon: IdCardLanyard,
        // },
      ],
    },
    {
      label: "Locações",
      items: [
        {
          href: "/clientes",
          label: "Clientes",
          resource: "clientes",
          icon: UsersRound,
        },
        {
          href: "/parceiros",
          label: "Parceiros",
          resource: "parceiros",
          icon: Handshake,
        },
        {
          href: "/proposta",
          label: "Proposta",
          resource: "propostas",
          icon: Receipt,
        },
        {
          href: "/contratos",
          label: "Contratos",
          resource: "contratos",
          icon: FileText,
        },
        {
          href: "/mobilizacao",
          label: "Mob/Desmob",
          resource: "mobilizacao",
          icon: Camera,
        },
        {
          href: "/medicoes",
          label: "Medições",
          resource: "medicoes",
          icon: ChartLine,
        },
        { href: "/nf-e", label: "NF-e", resource: "nf_e", icon: LibraryBig },
      ],
    },
    {
      label: "Operacional",
      items: [
        { href: "/frota", label: "Frota", resource: "frota", icon: Truck },
        {
          href: "/manutencao",
          label: "Manutenção",
          resource: "manutencao",
          icon: Wrench,
        },
        // usa a permissão de Manutenção; só aparece se o SUPER_ADMIN liberar a função para a empresa
        { href: "/mecanico", label: "O Mecânico (IA)", resource: "manutencao", icon: Bot, atalho: true },
        {
          href: "/acomp-revisao",
          label: "Acomp. Revisão",
          resource: "acomp_revisao",
          icon: Wrench,
        },
        {
          href: "/ajuda-motoristas",
          label: "Ajuda de motorista",
          resource: "ajudas_motoristas",
          icon: CircleQuestionMark,
        },
        {
          href: "/venda-avaria",
          label: "Venda/Avaria",
          resource: "venda_avaria",
          icon: CircleDollarSign,
        },
      ],
    },
    {
      label: "Suprimentos",
      items: [
        { href: "/estoque", label: "Almoxarifado", resource: "estoque", icon: Box },
        {
          href: "/pneus",
          label: "Pneus",
          resource: "pneus",
          icon: LoaderPinwheel,
        },
        {
          href: "/lista-compras",
          label: "Lista de Compras",
          resource: "lista_compras",
          icon: ShoppingCart,
        },
        {
          href: "/fornecedores",
          label: "Fornecedores",
          resource: "parceiros",
          icon: Handshake,
          atalho: true,
        },
      ],
    },
    {
      label: "Relatórios",
      items: [
        {
          href: "/relatorios",
          label: "Relatórios",
          resource: "relatorios",
          icon: BarChart3,
        },
      ],
    },
    // {
    //   label: "Sistema",
    //   items: [
    //     {
    //       href: "/tratativas",
    //       label: "Tratativas",
    //       resource: "tratativas",
    //       icon: Handshake,
    //     },
    //     { href: "/ajuda", label: "Ajuda", resource: "ajuda", icon: CircleHelp },
    //   ],
    // },
    {
      label: "Suporte",
      items: [
        { href: "/ajuda", label: "Central de Ajuda", icon: CircleHelp },
        { href: "/tutoriais", label: "Tutoriais", icon: CirclePlay },
      ],
    },
    // A sidebar encaixa "Consultas" (atalhos editáveis da empresa) antes deste último grupo.
    {
      label: "Configurações",
      items: [
        {
          href: "/usuarios",
          label: "Usuários",
          resource: "usuarios",
          icon: UsersRound,
        },
        {
          href: "/empresas",
          label: "Empresas",
          resource: "empresas",
          icon: Building2,
        },
        // só para o SUPER_ADMIN (ver sidebar); sem "resource" para não virar permissão que o cliente concede
        {
          href: "/planos",
          label: "Planos",
          icon: Layers,
        },
        {
          href: "/configuracoes",
          label: "Configurações",
          resource: "configuracoes",
          icon: Settings2,
        },
        {
          href: "/contas-bancarias",
          label: "Contas bancárias",
          resource: "fluxo",
          icon: Landmark,
          atalho: true,
        },
        {
          href: "/checklist",
          label: "Checklist",
          resource: "checklist",
          icon: Check,
        },
        {
          href: "/auditoria",
          label: "Auditoria",
          resource: "auditoria",
          icon: ShieldCheck,
          somenteAdmin: true,
        },
      ],
    },
  ];

export const modulosPermissoes = navGroups.flatMap((group) =>
  group.items
    .filter((item) => item.resource && !item.somenteAdmin && !item.atalho)
    .map((item) => ({
      resource: item.resource as string,
      label: item.label.trim(),
    })),
);

/** Blocos da Gestão à vista. A chave é a do BLOQUEIO: sem ela o bloco fica liberado. */
export const blocosPendencias = [
  { chave: "pendencias:bloq_manuais", label: "Pendências cadastradas" },
  { chave: "pendencias:bloq_medicoes", label: "Medições a gerar" },
  { chave: "pendencias:bloq_ajudas", label: "Ajudas de motorista/corretor a confirmar" },
  { chave: "pendencias:bloq_revisoes", label: "Revisões vencidas" },
  { chave: "pendencias:bloq_romaneios", label: "Romaneios de reforma" },
  { chave: "pendencias:bloq_os", label: "OS em aberto há 3 dias ou mais" },
];

/**
 * Nomes das ações específicas de cada módulo (as chaves vêm do catálogo do servidor, que também as confere).
 * Aparecem na tela de Permissões abaixo do módulo; editar/excluir ficam nas colunas da tabela.
 */
export const permissoesExtras: Record<
  string,
  { chave: string; label: string }[]
> = {
  manutencao: [
    { chave: "manutencao:reabrir", label: "Reabrir OS finalizada" },
    { chave: "manutencao:adiar_plano", label: "Adiar aviso do plano de manutenção (até 30 dias)" },
    { chave: "manutencao:os_preventiva", label: "Tipo de OS: Plano de Manutenção" },
    { chave: "manutencao:os_corretiva", label: "Tipo de OS: Manutenção / Corretiva" },
    { chave: "manutencao:os_pneus", label: "Tipo de OS: Troca de pneus" },
    { chave: "manutencao:os_despesa", label: "Tipo de OS: Despesa" },
  ],
  frota: [
    { chave: "frota:vencimentos", label: "Alterar datas de vencimento (tacógrafo, INMETRO, ANTT e outros)" },
    { chave: "frota:foto_incluir", label: "Fotos do veículo: incluir" },
    { chave: "frota:foto_alterar", label: "Fotos do veículo: alterar" },
    { chave: "frota:foto_excluir", label: "Fotos do veículo: excluir" },
  ],
  // Um interruptor por relatório (chave "rel:<tipo>"): cada usuário só gera os relatórios liberados.
  relatorios: [
    { chave: "rel:faturamento", label: "Faturamento por período" },
    { chave: "rel:lucro-empresa", label: "Resultado por empresa" },
    { chave: "rel:lucro-parceiros", label: "Resultado sobre parceiros" },
    { chave: "rel:a-pagar", label: "A pagar por período" },
    { chave: "rel:a-receber", label: "A receber por período" },
    { chave: "rel:pagar-receber", label: "Pagar e receber (juntos)" },
    { chave: "rel:estoque", label: "Estoque com custo" },
    { chave: "rel:estoque-sem-custo", label: "Estoque sem custo" },
    { chave: "rel:pneus-estoque", label: "Pneus em estoque (posição atual)" },
    { chave: "rel:pneus", label: "Pneus (entradas e saídas)" },
    { chave: "rel:resultado-placa", label: "Resultado por placa" },
    { chave: "rel:despesa-placa", label: "Despesas por placa" },
    { chave: "rel:clientes", label: "Clientes" },
    { chave: "rel:parceiros", label: "Parceiros" },
    { chave: "rel:pendencias", label: "Pendências" },
    { chave: "rel:frota", label: "Frota (posição atual)" },
    { chave: "rel:historico-manutencao", label: "Histórico de manutenção" },
  ],
  pneus: [
    { chave: "pneus:cadastrar", label: "Cadastrar pneu (entrada)" },
    { chave: "pneus:romaneio", label: "Ver romaneios e dar saída para reforma" },
    { chave: "pneus:romaneio_retorno", label: "Lançar retorno da reforma" },
    { chave: "pneus:inutilizar", label: "Saída por inutilização" },
    { chave: "pneus:retorno_estoque", label: "Voltar pneu para o estoque" },
  ],
  propostas: [
    { chave: "propostas:dizeres", label: "Alterar dizeres salvos (frases para reaproveitar)" },
  ],
  contas_pagar: [
    { chave: "contas_pagar:estornar", label: "Estornar pagamento (pede senha e motivo)" },
  ],
  contas_receber: [
    { chave: "contas_receber:estornar", label: "Estornar recebimento (pede senha e motivo)" },
  ],
  corretores: [
    { chave: "corretores:valores", label: "Ver valores (R$), telefone e dados de pagamento" },
  ],
};

/** Permissões antigas (por grupo) que liberavam cada relatório, usadas para quem ainda não tem a chave "rel:<tipo>". */
export const RELATORIO_PERMISSOES_ANTIGAS: Record<string, string[]> = {
  faturamento: ["rel-fin"],
  "lucro-empresa": ["rel-fin"],
  "lucro-parceiros": ["rel-fin"],
  "a-pagar": ["rel-cpagar"],
  "a-receber": ["rel-creceber"],
  "pagar-receber": ["rel-cpagar", "rel-creceber"],
  estoque: ["rel-estq"],
  "estoque-sem-custo": ["rel-estq"],
  pneus: ["rel-estq"],
  "pneus-estoque": ["rel-estq"],
  "resultado-placa": ["rel-resultado"],
  "despesa-placa": ["rel-cpagar"],
  clientes: ["rel-creceber"],
  parceiros: ["rel-cpagar"],
  pendencias: ["rel-estq"],
  frota: ["rel-estq"],
  "historico-manutencao": ["rel-os"],
};

/**
 * Preenche as chaves "rel:<tipo>" que o usuário ainda não tem a partir das permissões antigas por grupo,
 * para a tela de permissões mostrar o que ele realmente já pode gerar (e nada mudar para quem já usa).
 */
export function completarPermissoesRelatorios(permissoes: Permissoes): Permissoes {
  const completo: Permissoes = { ...permissoes };
  for (const [tipo, antigas] of Object.entries(RELATORIO_PERMISSOES_ANTIGAS)) {
    const chave = `rel:${tipo}`;
    if (Object.prototype.hasOwnProperty.call(completo, chave)) continue;
    completo[chave] = antigas.some((c) =>
      Object.prototype.hasOwnProperty.call(permissoes, c) ? permissoes[c] === true : permissoesPadrao[c] === true,
    );
  }
  return completo;
}

export const permissoesModulosPadrao: Permissoes = Object.fromEntries(
  modulosPermissoes.flatMap(({ resource }) => [
    [resource, true],
    [`${resource}:editar`, false],
    [`${resource}:excluir`, false],
  ]),
);
permissoesModulosPadrao["exclusao:autorizar"] = false;

export const permissoesPadrao: Permissoes = {
  "exclusao:autorizar": false,
  dash: false,
  whatsapp: false,
  adm: false,
  custo: true,
  preco: true,
  desc: true,
  "estq-edit": false,
  "venda-eq": false,
  "pneu-edit": false,
  rel: false,
  "rel-fin": false,
  "rel-os": true,
  "rel-frota": false,
  "rel-resultado": false,
  "rel-estq": true,
  "rel-cpagar": false,
  "rel-creceber": false,
  "rel-fin-imp": false,
  "rel-os-imp": true,
  "rel-frota-imp": false,
  "rel-resultado-imp": false,
  "rel-estq-imp": true,
  "rel-cpagar-imp": false,
  "rel-creceber-imp": false,
  "contas-dia": false,
  aniversarios: false,
  "confirma-ajuda": true,
  motivacao: true,
  "kpi-fin": false,
  "contas-banco": false,
  "backup-manual": false,
  exportar: false,
  "ajuda-custo": true,
  "ver-auditoria": false,
  "ver-resultado-placa": false,
  "gerenciar-usuarios": false,
  "enviar-email": false,
  seguro: false,
  "doc-veiculo": true,
  frota: true,
  "frota-criar": false,
  "frota-editar": false,
  "frota-excluir": false,
  manut: true,
  "manut-criar": true,
  "manut-editar": true,
  "manut-excluir": false,
  cts: false,
  "cts-criar": false,
  "cts-editar": false,
  "cts-excluir": false,
  meds: false,
  "meds-criar": false,
  "meds-editar": false,
  "meds-excluir": false,
  vend: true,
  "vend-criar": true,
  "vend-editar": true,
  "vend-excluir": false,
  estq: true,
  "estq-criar": true,
  "estq-editar": false,
  "estq-excluir": false,
  desp: false,
  "desp-criar": false,
  "desp-editar": false,
  "desp-excluir": false,
  fin: false,
  "fin-criar": false,
  "fin-editar": false,
  "fin-excluir": false,
  pneus: true,
  "pneus-criar": false,
  "pneus-editar": false,
  "pneus-excluir": false,
  "pneus-inutilizar": false,
  "pneus-romaneio": false,
  resultado: false,
  "resultado-criar": false,
  "resultado-editar": false,
  "resultado-excluir": false,
  clientes: false,
  "clientes-criar": false,
  "clientes-editar": false,
  "clientes-excluir": false,
  mob: true,
  "mob-criar": false,
  "mob-editar": false,
  "mob-excluir": false,
  func: false,
  "func-criar": false,
  "func-editar": false,
  "func-excluir": false,
  prej: false,
  "prej-criar": false,
  "prej-editar": false,
  "prej-excluir": false,
  sm: true,
  "sm-criar": true,
  "sm-editar": true,
  "sm-excluir": false,
  sist: false,
  "sist-criar": false,
  "sist-editar": false,
  "sist-excluir": false,
  cpagar: false,
  "cpagar-criar": false,
  "cpagar-editar": false,
  "cpagar-excluir": false,
  creceber: false,
  "creceber-criar": false,
  "creceber-editar": false,
  "creceber-excluir": false,
  prop: true,
  "prop-criar": true,
  "prop-editar": true,
  "prop-excluir": false,
  tratativas: false,
  "tratativas-criar": false,
  "tratativas-editar": false,
  "tratativas-excluir": false,
  "fatloc-ver": false,
  "fatloc-criar": false,
  "fatloc-excluir": false,
  "fatloc-enviar": false,
};

// Os extras valem pelo padrão do servidor até alguém alterar.
for (const lista of Object.values(permissoesExtras)) {
  for (const { chave } of lista)
    permissoesModulosPadrao[chave] = permissoesPadrao[chave] === true;
}

export const nomesPermissoes: Record<string, string> = {
  dash: "Dashboard",
  whatsapp: "WhatsApp",
  adm: "Administração",
  custo: "Visualizar custo",
  preco: "Visualizar preço",
  desc: "Visualizar descrição",
  "estq-edit": "Editar estoque",
  "venda-eq": "Vender equipamento",
  "pneu-edit": "Editar pneus",
  rel: "Relatórios",
  "rel-fin": "Relatório financeiro",
  "rel-os": "Relatório de ordens de serviço",
  "rel-frota": "Relatório de frota",
  "rel-resultado": "Relatório de resultado",
  "rel-estq": "Relatório de estoque",
  "rel-cpagar": "Relatório de contas a pagar",
  "rel-creceber": "Relatório de contas a receber",
  "rel-fin-imp": "Imprimir relatório financeiro",
  "rel-os-imp": "Imprimir relatório de OS",
  "rel-frota-imp": "Imprimir relatório de frota",
  "rel-resultado-imp": "Imprimir relatório de resultado",
  "rel-estq-imp": "Imprimir relatório de estoque",
  "rel-cpagar-imp": "Imprimir relatório de contas a pagar",
  "rel-creceber-imp": "Imprimir relatório de contas a receber",
  "contas-dia": "Contas do dia",
  aniversarios: "Aniversários",
  "confirma-ajuda": "Confirmar ajuda",
  motivacao: "Motivação",
  "kpi-fin": "KPIs financeiros",
  "contas-banco": "Contas bancárias",
  "backup-manual": "Backup manual",
  exportar: "Exportar dados",
  "ajuda-custo": "Ajuda de custo",
  "ver-auditoria": "Visualizar auditoria",
  "ver-resultado-placa": "Resultado por placa",
  "gerenciar-usuarios": "Gerenciar usuários",
  "enviar-email": "Enviar e-mail",
  seguro: "Seguros",
  "doc-veiculo": "Documentos do veículo",
  frota: "Frota",
  "frota-criar": "Criar veículo",
  "frota-editar": "Editar veículo",
  "frota-excluir": "Excluir veículo",
  manut: "Manutenção",
  "manut-criar": "Criar manutenção",
  "manut-editar": "Editar manutenção",
  "manut-excluir": "Excluir manutenção",
  cts: "Contratos",
  "cts-criar": "Criar contrato",
  "cts-editar": "Editar contrato",
  "cts-excluir": "Excluir contrato",
  meds: "Medições",
  "meds-criar": "Criar medição",
  "meds-editar": "Editar medição",
  "meds-excluir": "Excluir medição",
  vend: "Vendas",
  "vend-criar": "Criar venda",
  "vend-editar": "Editar venda",
  "vend-excluir": "Excluir venda",
  estq: "Estoque",
  "estq-criar": "Criar item no estoque",
  "estq-editar": "Editar item do estoque",
  "estq-excluir": "Excluir item do estoque",
  desp: "Despesas",
  "desp-criar": "Criar despesa",
  "desp-editar": "Editar despesa",
  "desp-excluir": "Excluir despesa",
  fin: "Financeiro",
  "fin-criar": "Criar lançamento financeiro",
  "fin-editar": "Editar lançamento financeiro",
  "fin-excluir": "Excluir lançamento financeiro",
  pneus: "Pneus",
  "pneus-criar": "Criar pneu",
  "pneus-editar": "Editar pneu",
  "pneus-excluir": "Excluir pneu",
  "pneus-inutilizar": "Inutilizar pneu (saída)",
  "pneus-romaneio": "Romaneio de reforma (criar/lançar retorno)",
  resultado: "Resultado",
  "resultado-criar": "Criar resultado",
  "resultado-editar": "Editar resultado",
  "resultado-excluir": "Excluir resultado",
  clientes: "Clientes",
  "clientes-criar": "Criar cliente",
  "clientes-editar": "Editar cliente",
  "clientes-excluir": "Excluir cliente",
  mob: "Mobilização",
  "mob-criar": "Criar mobilização",
  "mob-editar": "Editar mobilização",
  "mob-excluir": "Excluir mobilização",
  func: "Funcionários",
  "func-criar": "Criar funcionário",
  "func-editar": "Editar funcionário",
  "func-excluir": "Excluir funcionário",
  prej: "Prejuízos",
  "prej-criar": "Criar prejuízo",
  "prej-editar": "Editar prejuízo",
  "prej-excluir": "Excluir prejuízo",
  sist: "Sistema",
  "sist-criar": "Criar configuração",
  "sist-editar": "Editar configuração",
  "sist-excluir": "Excluir configuração",
  cpagar: "Contas a pagar",
  "cpagar-criar": "Criar conta a pagar",
  "cpagar-editar": "Editar conta a pagar",
  "cpagar-excluir": "Excluir conta a pagar",
  creceber: "Contas a receber",
  "creceber-criar": "Criar conta a receber",
  "creceber-editar": "Editar conta a receber",
  "creceber-excluir": "Excluir conta a receber",
  prop: "Propostas",
  "prop-criar": "Criar proposta",
  "prop-editar": "Editar proposta",
  "prop-excluir": "Excluir proposta",
  tratativas: "Tratativas",
  "tratativas-criar": "Criar tratativa",
  "tratativas-editar": "Editar tratativa",
  "tratativas-excluir": "Excluir tratativa",
  "fatloc-ver": "Visualizar fatura de locação",
  "fatloc-criar": "Criar fatura de locação",
  "fatloc-excluir": "Excluir fatura de locação",
  "fatloc-enviar": "Enviar fatura de locação",
};

export const bancos = [
  { id: 1, nome: "Banco do Brasil" },
  { id: 2, nome: "Caixa Econômica Federal" },
  { id: 3, nome: "Itaú" },
  { id: 4, nome: "Bradesco" },
  { id: 5, nome: "Santander" },
  { id: 6, nome: "Banco Safra" },
  { id: 7, nome: "Banco Inter" },
  { id: 8, nome: "Banco Original" },
  { id: 9, nome: "Banco BTG Pactual" },
  { id: 10, nome: "Banco Modal" },
  { id: 11, nome: "Sicoob" },
  { id: 12, nome: "Banco PAN" },
  { id: 13, nome: "Banco Votorantim" },
  { id: 14, nome: "Banco Daycoval" },
  { id: 15, nome: "Banco BMG" },
  { id: 16, nome: "Banco Panamericano" },
  { id: 17, nome: "Banco Mercantil do Brasil" },
  { id: 18, nome: "Banco Fibra" },
  { id: 19, nome: "Banco ABC Brasil" },
  { id: 20, nome: "Banco Banrisul" },
  { id: 21, nome: "Nubank" },
  { id: 22, nome: "C6 Bank" },
  { id: 23, nome: "Banco Next" },
  { id: 24, nome: "Banco Original" },
];

export const tipos_conta = [
  { id: 1, nome: "Corrente" },
  { id: 2, nome: "Poupança" },
  { id: 3, nome: "Investimento" },
];

export const CLAUSULA_PRAZO_PADRAO = `1. DO PRAZO: O PRESENTE CONTRATO VIGORARÁ PELO PRAZO MÍNIMO DE 12 (DOZE) MESES, CONTADOS A PARTIR DA DATA DE INÍCIO DA LOCAÇÃO.
2. DA FIDELIDADE: OS PRIMEIROS 6 (SEIS) MESES DE VIGÊNCIA CONSTITUEM PERÍODO DE FIDELIDADE INTEGRAL.
3. DA RESCISÃO ATÉ O 6º MÊS: CASO A RESCISÃO OCORRA ANTES DE COMPLETADO O 6º MÊS DE VIGÊNCIA, A CONTRATANTE OBRIGA-SE AO PAGAMENTO DOS ALUGUÉIS MENSAIS VINCENDOS ATÉ O ENCERRAMENTO DO PERÍODO DE FIDELIDADE.

A MESMA REGRA SE APLICA À DEVOLUÇÃO PARCIAL OU REDUÇÃO DA QUANTIDADE DE EQUIPAMENTOS, POR EQUIPAMENTO RETIRADO.`;

export const RESPONSABILIDADES_PADRAO = `EFETUAR OS PAGAMENTOS NAS DATAS DE VENCIMENTO ACORDADAS, CONFORME CONDIÇÕES COMERCIAIS ESTABELECIDAS NESTA PROPOSTA.
OPERADOR DEVIDAMENTE TREINADO E QUALIFICADO PARA TAL OPERAÇÃO.
ABASTECIMENTO DO VEÍCULO.
GUARDA DO VEÍCULO/EQUIPAMENTO.
REALIZAR A LAVAGEM E LUBRIFICAÇÃO A CADA 15 DIAS.
CUMPRIR PLANO DE MANUTENÇÃO.
MATERIAL DE DESGASTE (LÂMPADAS, FUSÍVEIS, DISCO/BOBINA TACÓGRAFO, SIRENE DE RÉ, FUROS E CORTE EM PNEUS, DESGASTE PREMATURO DE PNEUS E PEÇAS).
MATERIAL DE DESGASTE DO IMPLEMENTO.
SOLICITAR À CONTRATADA A MANUTENÇÃO PREVENTIVA DE ACORDO COM O PLANO DE MANUTENÇÃO E CORRETIVA.
AVARIAS POR MAU USO E DESGASTE ANORMAL.
QUALQUER ALTERAÇÃO OU MANUTENÇÃO NO VEÍCULO/EQUIPAMENTO SEM AUTORIZAÇÃO DA CONTRATADA.
CEDER À CONTRATADA 1 (UM) DIA POR MÊS PARA REALIZAR MANUTENÇÕES SEM DESCONTO EM MEDIÇÃO.
GUARDA, VIGILÂNCIA E SEGURANÇA DO EQUIPAMENTO 24 HORAS, INCLUSIVE FORA DO HORÁRIO DE OPERAÇÃO, FINAIS DE SEMANA E PARADAS.
VEDADA A SUBLOCAÇÃO, CESSÃO OU TRANSFERÊNCIA DO EQUIPAMENTO A TERCEIROS OU A OUTRA FRENTE DE SERVIÇO SEM AUTORIZAÇÃO PRÉVIA E ESCRITA DA CONTRATADA.
A CONTRATADA NÃO POSSUI OBRIGAÇÃO DE FORNECIMENTO DE EQUIPAMENTO RESERVA.
O EQUIPAMENTO DEVERÁ SER DEVOLVIDO NAS MESMAS CONDIÇÕES EM QUE FOI ENTREGUE, CONFORME TERMO DE ENTREGA E VISTORIA, RESSALVADO O DESGASTE NATURAL DO USO NORMAL.`;

export const SEGURO_PADRAO = `COLISÃO COM TERCEIROS (SIM)
COBERTURA CONTRA FURTO 80% FIPE, ROUBO, COLISÃO (CASCO) E INCÊNDIO PROVENIENTE DE ACIDENTE (SIM)
GUINCHO (NÃO) QUANDO O DEFEITO FOR DE RESPONSABILIDADE DA CONTRATADA.
COBERTURA DE OPERAÇÃO EM LOCAIS DE RISCO, PRÓXIMO À ÁGUA E BARRAGENS (NÃO)
COBERTURA DE VIDROS (NÃO)
COBERTURA DOS IMPLEMENTOS (NÃO)`;

export const gruposFotos = [
  {
    id: "frente-input",
    grupo: "frente",
    titulo: "🟡 Frente",
  },
  {
    id: "traseira-input",
    grupo: "traseira",
    titulo: "🟡 Traseira",
  },
  {
    id: "lateral-esquerda-input",
    grupo: "lateral_esquerda",
    titulo: "🟡 Lateral Esquerda",
  },
  {
    id: "lateral-direita-input",
    grupo: "lateral_direita",
    titulo: "🟡 Lateral Direita",
  },
  {
    id: "painel-input",
    grupo: "painel_km",
    titulo: "🟡 Painel / KM - Horímetro",
  },
  {
    id: "implementos-input",
    grupo: "implementos",
    titulo: "🟡 Implementos",
  },
  {
    id: "interior-input",
    grupo: "interior_cabine",
    titulo: "🟡 Interior da Cabine",
  },
  {
    id: "equipamentos-input",
    grupo: "macaco_chave",
    titulo:
      "🟡 Macaco / Chave de Roda / Cabo de Força / Pino de Reboque / Triângulo / Extintor",
  },
  {
    id: "calco-input",
    grupo: "calco_cones",
    titulo: "🟡 Calço de Roda / Cones",
  },
  {
    id: "outros-input",
    grupo: "outros_acessorios",
    titulo: "📁 Outros",
    opcional: true,
  },
  {
    id: "avarias-input",
    grupo: "avarias",
    titulo: "🔴 Avarias / Danos já existentes",
    opcional: true,
  },
  {
    id: "cnh-input",
    grupo: "cnh_motorista",
    titulo: "📁 CNH do Motorista",
    opcional: true,
  },
];

/** Grupos de fotos antigos que foram reunidos em "macaco_chave" (continuam aparecendo no PDF e na edição). */
export const GRUPOS_FOTOS_LEGADOS: Record<string, string[]> = {
  macaco_chave: ["triangulo_reboque", "cabo_forca"],
};

/** Fotos de um grupo, incluindo as dos grupos legados que foram reunidos nele. */
export function fotosDoGrupo(
  fotos: Record<string, string[]> | null | undefined,
  grupo: string,
): string[] {
  const lista = [grupo, ...(GRUPOS_FOTOS_LEGADOS[grupo] ?? [])];
  return lista.flatMap((chave) => fotos?.[chave] ?? []);
}
