/**
 * Tutoriais em vídeo do canal da Sistavra. Para incluir um vídeo novo, acrescente uma linha:
 * `id` é o código do YouTube (youtube.com/watch?v=ID).
 */
export const CANAL_YOUTUBE = "https://www.youtube.com/@Sistavra";

export type Tutorial = { id: string; titulo: string; duracao: string };

export const TUTORIAIS: Tutorial[] = [
  { id: "Sz5EzuGOfbs", titulo: "Gestão à vista", duracao: "1:06" },
  { id: "xcsux2SBFTU", titulo: "Financeiro", duracao: "4:18" },
  { id: "z0ZW7nfr5ZU", titulo: "Clientes, parceiros e fornecedores", duracao: "2:03" },
  { id: "wUMaq4uzEOo", titulo: "Propostas e contratos", duracao: "3:54" },
  { id: "AWqIuIAdhIQ", titulo: "Mobilização e desmobilização", duracao: "2:38" },
  { id: "zW18YMV0C7Q", titulo: "Medições de frota e parceiros", duracao: "4:20" },
  { id: "MP0xcZIm0hU", titulo: "Frota, implementos e financiamentos", duracao: "4:13" },
  { id: "rU6HRFgcaPs", titulo: "Manutenção e ordens de serviço", duracao: "4:00" },
  { id: "hEaJ_4heSTE", titulo: "Plano de manutenção e acompanhamento de revisão", duracao: "4:10" },
  { id: "B02q7PPo4ts", titulo: "Vendas e avarias", duracao: "2:32" },
  { id: "HlkRdQgOZCA", titulo: "Almoxarifado e lista de compras", duracao: "2:40" },
  { id: "1YhIZ0x8Cd4", titulo: "Estoque de pneus e reformadora", duracao: "3:32" },
  { id: "pzSEStOeA_o", titulo: "Relatórios e consultas", duracao: "1:59" },
  { id: "tUp4RamO_MY", titulo: "Configurações, permissões e auditoria", duracao: "3:42" },
  { id: "yJXuYo7fV2A", titulo: "Suporte e Central de Ajuda", duracao: "2:06" },
];
