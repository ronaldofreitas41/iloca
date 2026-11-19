package br.com.iloca.shared.kafka;

import br.com.iloca.shared.security.Sessao;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Instant;

/** Publica a trilha de auditoria. Falha de auditoria nunca derruba a operação principal. */
@Singleton
public class Auditor {

    private static final Logger LOG = LoggerFactory.getLogger(Auditor.class);

    private final AuditoriaProducer producer;

    public Auditor(AuditoriaProducer producer) {
        this.producer = producer;
    }

    public void registrar(Sessao sessao, String acao, String modulo, Object registroId, String descricao) {
        try {
            String id = registroId == null ? null : String.valueOf(registroId);
            String texto = descricao == null ? "" : descricao.substring(0, Math.min(descricao.length(), 2000));
            producer.enviar(sessao.empresaId() == null ? "global" : String.valueOf(sessao.empresaId()),
                    new AuditoriaEventDTO(sessao.empresaId(), sessao.usuarioId(), sessao.nome(),
                            acao, modulo, id, texto, Instant.now()));
        } catch (RuntimeException e) {
            LOG.warn("Falha ao publicar auditoria ({} {}): {}", acao, modulo, e.getMessage());
        }
    }
}
