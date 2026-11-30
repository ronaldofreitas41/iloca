package br.com.iloca.cadastros.common.romaneio;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.util.List;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record RomaneioRequestDTO(
        @JsonProperty("numero") String numero,
        @JsonProperty("reformadora") String reformadora,
        @JsonProperty("data_saida") Object dataSaida,
        @JsonProperty("previsao_retorno") Object previsaoRetorno,
        @JsonProperty("status") String status,
        @JsonProperty("observacoes") String observacoes,
        @JsonProperty("criado_por") String criadoPor,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("retornado_em") Object retornadoEm,
        /** Pneus que saem para a reformadora; usado somente na criação. */
        @JsonProperty("pneu_ids") List<String> pneuIds,
        /** Retorno dos pneus: ainda não portado, por isso é recusado em vez de ignorado. */
        @JsonProperty("itens") List<Object> itens) {}
