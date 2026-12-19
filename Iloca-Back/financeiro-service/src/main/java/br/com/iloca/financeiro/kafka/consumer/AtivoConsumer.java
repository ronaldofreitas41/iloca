package br.com.iloca.financeiro.kafka.consumer;

import br.com.iloca.financeiro.kafka.Topics;
import br.com.iloca.financeiro.kafka.event.AtivoVendidoEventDTO;
import br.com.iloca.financeiro.services.LancamentoVendaAtivoService;
import io.micronaut.configuration.kafka.annotation.KafkaListener;
import io.micronaut.configuration.kafka.annotation.OffsetReset;
import io.micronaut.configuration.kafka.annotation.Topic;

@KafkaListener(groupId = "financeiro-service", offsetReset = OffsetReset.EARLIEST)
public class AtivoConsumer {

    private final LancamentoVendaAtivoService service;

    public AtivoConsumer(LancamentoVendaAtivoService service) {
        this.service = service;
    }

    @Topic(Topics.ATIVO_VENDIDO)
    public void vendido(AtivoVendidoEventDTO evento) {
        service.gerar(evento);
    }
}
