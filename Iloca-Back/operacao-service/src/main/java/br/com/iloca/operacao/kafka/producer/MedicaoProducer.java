package br.com.iloca.operacao.kafka.producer;

import br.com.iloca.operacao.kafka.Topics;
import br.com.iloca.operacao.kafka.event.MedicaoAprovadaEventDTO;
import br.com.iloca.operacao.kafka.event.MedicaoRetornadaEventDTO;
import io.micronaut.configuration.kafka.annotation.KafkaClient;
import io.micronaut.configuration.kafka.annotation.KafkaKey;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaClient
public interface MedicaoProducer {

    @Topic(Topics.MEDICAO_APROVADA)
    void aprovada(@KafkaKey String chave, MedicaoAprovadaEventDTO evento);

    @Topic(Topics.MEDICAO_RETORNADA)
    void retornada(@KafkaKey String chave, MedicaoRetornadaEventDTO evento);
}
