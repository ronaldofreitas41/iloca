package br.com.iloca.cadastros.kafka;

import io.micronaut.configuration.kafka.annotation.KafkaClient;
import io.micronaut.configuration.kafka.annotation.KafkaKey;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaClient
public interface FinanciamentoProducer {

    @Topic("iloca.financiamento.gerado")
    void gerado(@KafkaKey String chave, FinanciamentoGeradoEventDTO evento);
}
