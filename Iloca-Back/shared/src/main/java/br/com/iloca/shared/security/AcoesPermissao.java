package br.com.iloca.shared.security;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Ações específicas que o ADMIN pode liberar além de acessar / criar-editar / excluir de cada módulo.
 * Usadas pelo catálogo de permissões (iam) e conferidas nos serviços com {@link Sessao#exigirAcao}.
 */
public final class AcoesPermissao {

    public static final String PNEUS_CADASTRAR = "pneus:cadastrar";
    public static final String PNEUS_ROMANEIO = "pneus:romaneio";
    /** Lançar o retorno da reformadora (separado de "pneus:romaneio", que só cobre ver e dar saída). */
    public static final String PNEUS_ROMANEIO_RETORNO = "pneus:romaneio_retorno";
    public static final String PNEUS_INUTILIZAR = "pneus:inutilizar";
    public static final String PNEUS_RETORNO_ESTOQUE = "pneus:retorno_estoque";
    public static final String MANUTENCAO_REABRIR = "manutencao:reabrir";
    /** Adiar (até 30 dias, renovável) o aviso de item vencido do plano de manutenção; a revisão preventiva não adia. */
    public static final String MANUTENCAO_ADIAR_PLANO = "manutencao:adiar_plano";
    /** Tipos de OS que o usuário pode abrir ou trocar na OS. */
    public static final String MANUTENCAO_OS_PREVENTIVA = "manutencao:os_preventiva";
    public static final String MANUTENCAO_OS_CORRETIVA = "manutencao:os_corretiva";
    public static final String MANUTENCAO_OS_PNEUS = "manutencao:os_pneus";
    public static final String MANUTENCAO_OS_DESPESA = "manutencao:os_despesa";
    /** Alterar datas de vencimento do veículo (tacógrafo, INMETRO, CRLV, seguro e outros). */
    public static final String FROTA_VENCIMENTOS = "frota:vencimentos";
    public static final String FROTA_FOTO_INCLUIR = "frota:foto_incluir";
    public static final String FROTA_FOTO_ALTERAR = "frota:foto_alterar";
    public static final String FROTA_FOTO_EXCLUIR = "frota:foto_excluir";
    /** Estornar pagamento ou recebimento (exige também a senha e o motivo). */
    public static final String CONTAS_PAGAR_ESTORNAR = "contas_pagar:estornar";
    public static final String CONTAS_RECEBER_ESTORNAR = "contas_receber:estornar";
    public static final String CORRETORES_VALORES = "corretores:valores";
    /** Salvar/excluir frases (dizeres) no banco para reaproveitar em outras propostas. */
    public static final String PROPOSTAS_DIZERES = "propostas:dizeres";

    /** Relatórios: um interruptor por tipo ("rel:faturamento", "rel:estoque"...). */
    public static final List<String> RELATORIOS = List.of(
            "faturamento", "lucro-empresa", "lucro-parceiros", "a-pagar", "a-receber", "pagar-receber",
            "estoque", "estoque-sem-custo", "pneus-estoque", "pneus", "resultado-placa", "despesa-placa",
            "clientes", "parceiros", "pendencias", "frota", "historico-manutencao");

    private AcoesPermissao() {}

    public static String relatorio(String tipo) {
        return "rel:" + tipo;
    }

    /** Módulo -> ações específicas dele, na ordem em que aparecem na tela de permissões. */
    public static Map<String, List<String>> porModulo() {
        Map<String, List<String>> mapa = new LinkedHashMap<>();
        mapa.put("pneus", List.of(PNEUS_CADASTRAR, PNEUS_ROMANEIO, PNEUS_ROMANEIO_RETORNO, PNEUS_INUTILIZAR, PNEUS_RETORNO_ESTOQUE));
        mapa.put("manutencao", List.of(MANUTENCAO_REABRIR, MANUTENCAO_ADIAR_PLANO, MANUTENCAO_OS_PREVENTIVA, MANUTENCAO_OS_CORRETIVA, MANUTENCAO_OS_PNEUS,
                MANUTENCAO_OS_DESPESA));
        mapa.put("frota", List.of(FROTA_VENCIMENTOS, FROTA_FOTO_INCLUIR, FROTA_FOTO_ALTERAR, FROTA_FOTO_EXCLUIR));
        mapa.put("contas_pagar", List.of(CONTAS_PAGAR_ESTORNAR));
        mapa.put("contas_receber", List.of(CONTAS_RECEBER_ESTORNAR));
        mapa.put("corretores", List.of(CORRETORES_VALORES));
        mapa.put("propostas", List.of(PROPOSTAS_DIZERES));
        mapa.put("relatorios", RELATORIOS.stream().map(AcoesPermissao::relatorio).toList());
        return mapa;
    }
}
