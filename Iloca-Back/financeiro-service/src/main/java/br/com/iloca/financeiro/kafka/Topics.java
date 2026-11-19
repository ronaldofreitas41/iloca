package br.com.iloca.financeiro.kafka;

public final class Topics {
    /** Publicado pelo operacao-service quando uma medição é aprovada ou retornada. */
    public static final String MEDICAO_APROVADA = "iloca.medicao.aprovada";
    public static final String MEDICAO_RETORNADA = "iloca.medicao.retornada";

    private Topics() {}
}
