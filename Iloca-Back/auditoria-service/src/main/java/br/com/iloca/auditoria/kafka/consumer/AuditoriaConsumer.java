package br.com.iloca.auditoria.kafka.consumer;

import br.com.iloca.auditoria.services.AuditoriaService;
import br.com.iloca.shared.kafka.AuditoriaEventDTO;
import br.com.iloca.shared.kafka.Topics;
import io.micronaut.configuration.kafka.annotation.KafkaListener;
import io.micronaut.configuration.kafka.annotation.OffsetReset;
import io.micronaut.configuration.kafka.annotation.Topic;

/** Consome a trilha publicada por todos os serviços (tópico iloca.auditoria). */
@KafkaListener(groupId = "auditoria-service", offsetReset = OffsetReset.EARLIEST)
public class AuditoriaConsumer {

    private final AuditoriaService service;

    public AuditoriaConsumer(AuditoriaService service) {
        this.service = service;
    }

    @Topic(Topics.AUDITORIA)
    public void receber(AuditoriaEventDTO evento) {
        service.registrar(evento);
    }
}
