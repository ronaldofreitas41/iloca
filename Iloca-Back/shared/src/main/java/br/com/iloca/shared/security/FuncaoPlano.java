package br.com.iloca.shared.security;

import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Locale;

/**
 * Funções que o plano da empresa libera (matriz comercial "iLoca – Planos e regras de programação" V01).
 * É o único lugar que diz o que cada plano inclui. O id (nome em minúsculas) vai no JWT e no banco: não renomear.
 *
 * As {@code chaves} são as permissões que a função governa. Quando duas funções governam a mesma chave (parceiros
 * e fornecedores são a mesma tela no servidor), basta uma delas; a diferença é conferida no serviço com
 * {@link Sessao#exigirFuncao}.
 *
 * Usuários, Empresas, Configurações e Central de Ajuda fazem parte de todos os planos e não entram aqui.
 */
public enum FuncaoPlano {

    GESTAO_VISTA("Visão geral", "Gestão à vista", Nivel.BASICO, "pendencias", "rel:pendencias"),

    DASHBOARD("Financeiro", "Dashboard", Nivel.BASICO, "dashboard"),
    CONTAS_PAGAR("Financeiro", "Contas a pagar (com renegociação)", Nivel.BASICO, "contas_pagar"),
    CONTAS_RECEBER("Financeiro", "Contas a receber", Nivel.BASICO, "contas_receber"),
    CONTAS_VENCER("Financeiro", "Contas a vencer", Nivel.ESSENCIAL, "contas_vencidas"),
    FLUXO_CAIXA("Financeiro", "Fluxo de caixa", Nivel.BASICO, "fluxo"),
    CONTAS_BANCARIAS("Financeiro", "Contas bancárias e acertos", Nivel.BASICO, "fluxo"),
    INADIMPLENCIA("Financeiro", "Inadimplência e negociação", Nivel.BASICO, "prejuizos"),
    CORRETORES("Financeiro", "Corretores e comissões recorrentes", Nivel.ESSENCIAL, "corretores"),
    SEGUROS("Financeiro", "Seguros e controle de apólices", Nivel.ESSENCIAL, "seguro"),

    CLIENTES("Locações", "Clientes", Nivel.BASICO, "clientes", "rel:clientes"),
    PARCEIROS("Locações", "Parceiros", Nivel.ESSENCIAL, "parceiros", "rel:parceiros", "rel:lucro-parceiros"),
    PROPOSTAS("Locações", "Propostas comerciais", Nivel.BASICO, "propostas"),
    CONTRATOS("Locações", "Contratos e alertas", Nivel.ESSENCIAL, "contratos"),
    MOBILIZACAO("Locações", "Mobilização e desmobilização", Nivel.BASICO, "mobilizacao"),
    MEDICOES_FROTA("Locações", "Medições de frota própria", Nivel.BASICO, "medicoes"),
    MEDICOES_PARCEIROS("Locações", "Medições de terceiros e parceiros", Nivel.ESSENCIAL, "medicoes"),
    NFE("Locações", "NF-e (atalho de emissão)", Nivel.ESSENCIAL, "nf_e"),

    FROTA("Operacional", "Frota (com controle de financiamentos)", Nivel.BASICO, "frota", "rel:frota"),
    IMPLEMENTOS("Operacional", "Implementos: cadastro e vínculo", Nivel.ESSENCIAL),
    VENDA_ATIVO("Operacional", "Venda de veículos e implementos", Nivel.ESSENCIAL),
    OS_CORRETIVA("Operacional", "OS – Manutenção corretiva", Nivel.BASICO, "manutencao", "manutencao:os_corretiva"),
    OS_PLANO("Operacional", "OS – Plano de manutenção", Nivel.BASICO, "manutencao", "manutencao:os_preventiva", "manutencao:adiar_plano"),
    OS_PNEUS("Operacional", "OS – Troca de pneus", Nivel.ESSENCIAL, "manutencao", "manutencao:os_pneus"),
    OS_DESPESAS("Operacional", "OS – Despesas por veículo", Nivel.BASICO, "manutencao", "manutencao:os_despesa"),
    REVISAO_FROTA("Operacional", "Acompanhamento de revisão – frota própria", Nivel.ESSENCIAL, "acomp_revisao"),
    REVISAO_TERCEIROS("Operacional", "Acompanhamento de revisão – terceiros", Nivel.BASICO, "acomp_revisao"),
    AJUDA_MOTORISTAS("Operacional", "Ajuda de custo para motoristas", Nivel.BASICO, "ajudas_motoristas"),
    VENDAS_AVARIAS("Operacional", "Vendas e avarias", Nivel.ESSENCIAL, "venda_avaria"),

    ALMOXARIFADO("Suprimentos", "Almoxarifado e estoque de peças", Nivel.BASICO, "estoque"),
    PNEUS("Suprimentos", "Estoque individual de pneus", Nivel.ESSENCIAL, "pneus", "rel:pneus", "rel:pneus-estoque"),
    ROMANEIOS("Suprimentos", "Romaneios de reforma e retorno", Nivel.ESSENCIAL, "pneus:romaneio", "pneus:romaneio_retorno"),
    CARCACAS("Suprimentos", "Devolução de carcaças", Nivel.ESSENCIAL),
    LISTA_COMPRAS("Suprimentos", "Lista de compras", Nivel.BASICO, "lista_compras"),
    FORNECEDORES("Suprimentos", "Fornecedores", Nivel.BASICO, "parceiros"),

    RELATORIOS_FINANCEIROS("Relatórios", "Resultado da empresa e relatórios financeiros", Nivel.BASICO, "relatorios",
            "rel:faturamento", "rel:lucro-empresa", "rel:a-pagar", "rel:a-receber", "rel:pagar-receber"),
    RESULTADO_VEICULO("Relatórios", "Resultado por veículo", Nivel.BASICO, "relatorios", "rel:resultado-placa", "rel:despesa-placa"),
    HISTORICO_VEICULO("Relatórios", "Histórico de manutenção e despesas", Nivel.ESSENCIAL, "relatorios", "rel:historico-manutencao"),
    RELATORIOS_ESTOQUE("Relatórios", "Relatórios de estoque e compras", Nivel.BASICO, "relatorios", "rel:estoque", "rel:estoque-sem-custo"),

    CONSULTAS("Outros", "Consultas e atalhos externos", Nivel.ESSENCIAL),
    /** Só o cadastro: os modelos continuam legíveis para a mobilização e a OS, que os usam. */
    CHECKLISTS("Outros", "Checklists personalizados", Nivel.ESSENCIAL, "checklist:criar", "checklist:editar", "checklist:excluir"),
    /** Só a consulta: a trilha continua sendo gravada em todos os planos. */
    AUDITORIA("Outros", "Auditoria (consulta por usuário)", Nivel.ESSENCIAL),

    // Ainda sem tela no sistema: já ficam configuradas para quando forem publicadas.
    ROBO_ZAP("Em desenvolvimento", "Robô Zap", Nivel.ESSENCIAL),
    SERVICOS("Em desenvolvimento", "Serviços – Parte Diária Digital", Nivel.PRO),

    /** Exige também a permissão "manutencao". */
    MECANICO_IA("Inteligência artificial", "O Mecânico – assistente de manutenção (em teste)", Nivel.EXTRA);

    /** Cada nível inclui tudo do anterior. EXTRA não entra em plano nenhum: só liberado função a função. */
    public enum Nivel { BASICO, ESSENCIAL, PRO, EXTRA }

    private final String grupo;
    private final String rotulo;
    private final Nivel nivel;
    private final List<String> chaves;

    FuncaoPlano(String grupo, String rotulo, Nivel nivel, String... chaves) {
        this.grupo = grupo;
        this.rotulo = rotulo;
        this.nivel = nivel;
        this.chaves = List.of(chaves);
    }

    public String id() { return name().toLowerCase(Locale.ROOT); }

    public String grupo() { return grupo; }

    public String rotulo() { return rotulo; }

    public Nivel nivel() { return nivel; }

    public boolean disponivel() { return this != ROBO_ZAP && this != SERVICOS; }

    public static List<String> ids() {
        return Arrays.stream(values()).map(FuncaoPlano::id).toList();
    }

    /**
     * A chave de permissão ("pneus", "pneus:editar", "rel:pneus"...) cabe no plano? Vale a regra da própria chave e a
     * do módulo dela. Chave que nenhuma função governa é livre.
     */
    public static boolean permite(Collection<String> bloqueios, String chave) {
        if (bloqueios.isEmpty()) return true;
        int doisPontos = chave.indexOf(':');
        return livre(bloqueios, chave) && (doisPontos < 0 || livre(bloqueios, chave.substring(0, doisPontos)));
    }

    private static boolean livre(Collection<String> bloqueios, String chave) {
        boolean governada = false;
        for (FuncaoPlano f : values()) {
            if (!f.chaves.contains(chave)) continue;
            if (!bloqueios.contains(f.id())) return true;
            governada = true;
        }
        return !governada;
    }
}
