package br.com.iloca.operacao.kafka;

public final class Topics {
    /** Consumidos pelo financeiro-service (mesmos nomes em financeiro.kafka.Topics). */
    public static final String MEDICAO_APROVADA = "iloca.medicao.aprovada";
    public static final String MEDICAO_RETORNADA = "iloca.medicao.retornada";

    private Topics() {}
}
