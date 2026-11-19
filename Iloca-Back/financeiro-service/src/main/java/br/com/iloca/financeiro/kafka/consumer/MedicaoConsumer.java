package br.com.iloca.financeiro.kafka.consumer;

import br.com.iloca.financeiro.kafka.Topics;
import br.com.iloca.financeiro.kafka.event.MedicaoAprovadaEventDTO;
import br.com.iloca.financeiro.kafka.event.MedicaoRetornadaEventDTO;
import br.com.iloca.financeiro.services.LancamentoMedicaoService;
import io.micronaut.configuration.kafka.annotation.KafkaListener;
import io.micronaut.configuration.kafka.annotation.OffsetReset;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaListener(groupId = "financeiro-service", offsetReset = OffsetReset.EARLIEST)
public class MedicaoConsumer {

    private final LancamentoMedicaoService service;

    public MedicaoConsumer(LancamentoMedicaoService service) {
        this.service = service;
    }

    @Topic(Topics.MEDICAO_APROVADA)
    public void aprovada(MedicaoAprovadaEventDTO evento) {
        service.aprovada(evento);
    }

    @Topic(Topics.MEDICAO_RETORNADA)
    public void retornada(MedicaoRetornadaEventDTO evento) {
        service.retornada(evento);
    }
}
