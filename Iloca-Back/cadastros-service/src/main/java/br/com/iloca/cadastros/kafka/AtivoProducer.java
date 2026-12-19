package br.com.iloca.cadastros.kafka;

import io.micronaut.configuration.kafka.annotation.KafkaClient;
import io.micronaut.configuration.kafka.annotation.KafkaKey;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaClient
public interface AtivoProducer {

    @Topic("iloca.ativo.vendido")
    void vendido(@KafkaKey String chave, AtivoVendidoEventDTO evento);
}
