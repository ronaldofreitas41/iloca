package br.com.iloca.shared.kafka;

/** Tópicos compartilhados por mais de um serviço. Tópicos de domínio ficam no Topics de cada serviço. */
public final class Topics {
    public static final String AUDITORIA = "iloca.auditoria";

    private Topics() {}
}
