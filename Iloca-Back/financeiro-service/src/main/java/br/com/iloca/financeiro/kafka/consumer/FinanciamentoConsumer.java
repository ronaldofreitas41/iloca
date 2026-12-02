package br.com.iloca.financeiro.kafka.consumer;

import br.com.iloca.financeiro.kafka.Topics;
import br.com.iloca.financeiro.kafka.event.FinanciamentoGeradoEventDTO;
import br.com.iloca.financeiro.services.LancamentoFinanciamentoService;
import io.micronaut.configuration.kafka.annotation.KafkaListener;
import io.micronaut.configuration.kafka.annotation.OffsetReset;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaListener(groupId = "financeiro-service", offsetReset = OffsetReset.EARLIEST)
public class FinanciamentoConsumer {

    private final LancamentoFinanciamentoService service;

    public FinanciamentoConsumer(LancamentoFinanciamentoService service) {
        this.service = service;
    }

    @Topic(Topics.FINANCIAMENTO_GERADO)
    public void gerado(FinanciamentoGeradoEventDTO evento) {
        service.gerar(evento);
    }
}
