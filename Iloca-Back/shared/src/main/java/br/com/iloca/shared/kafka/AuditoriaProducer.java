package br.com.iloca.shared.kafka;

import io.micronaut.configuration.kafka.annotation.KafkaClient;
import io.micronaut.configuration.kafka.annotation.KafkaKey;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaClient
public interface AuditoriaProducer {

    @Topic(Topics.AUDITORIA)
    void enviar(@KafkaKey String chave, AuditoriaEventDTO evento);
}
