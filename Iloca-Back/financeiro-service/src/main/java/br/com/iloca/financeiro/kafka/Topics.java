package br.com.iloca.financeiro.kafka;

public final class Topics {
    /** Publicado pelo operacao-service quando uma medição é aprovada ou retornada. */
    public static final String MEDICAO_APROVADA = "iloca.medicao.aprovada";
    public static final String MEDICAO_RETORNADA = "iloca.medicao.retornada";

    /** Publicado pelo cadastros-service quando um veículo/implemento financiado recebe as parcelas. */
    public static final String FINANCIAMENTO_GERADO = "iloca.financiamento.gerado";

    /** Publicado pelo cadastros-service quando um veículo da frota é vendido. */
    public static final String ATIVO_VENDIDO = "iloca.ativo.vendido";

    private Topics() {}
}
