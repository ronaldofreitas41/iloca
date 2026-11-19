package br.com.iloca.iam.kafka.producer;

import br.com.iloca.iam.kafka.Topics;
import br.com.iloca.iam.kafka.event.EmpresaEventDTO;
import io.micronaut.configuration.kafka.annotation.KafkaClient;
import io.micronaut.configuration.kafka.annotation.KafkaKey;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaClient
public interface EmpresaProducer {

    @Topic(Topics.EMPRESAS)
    void enviar(@KafkaKey String empresaId, EmpresaEventDTO evento);
}
