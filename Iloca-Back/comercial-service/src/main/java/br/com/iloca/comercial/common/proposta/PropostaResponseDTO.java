package br.com.iloca.comercial.common.proposta;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record PropostaResponseDTO(
        @JsonProperty("id") String id,
        @JsonProperty("empresaId") String empresaEmitenteId,
        @JsonProperty("data") LocalDate data,
        @JsonProperty("validade") LocalDate validade,
        @JsonProperty("contratante") String contratante,
        @JsonProperty("obra") String obra,
        @JsonProperty("veiculo") String veiculo,
        @JsonProperty("modelo") String modelo,
        @JsonProperty("ano") String ano,
        @JsonProperty("qtd") Integer qtd,
        @JsonProperty("cobrancaModo") String cobrancaModo,
        @JsonProperty("turnoFechado") Integer turnoFechado,
        @JsonProperty("valorFechado") BigDecimal valorFechado,
        @JsonProperty("km") String km,
        @JsonProperty("horimetro") String horimetro,
        @JsonProperty("mostrarKmHr") Boolean mostrarKmHr,
        @JsonProperty("linhas") Object linhas,
        @JsonProperty("franquia") String franquia,
        @JsonProperty("obs") String obs,
        @JsonProperty("mobilTipo") String mobilTipo,
        @JsonProperty("mobilValor") BigDecimal mobilValor,
        @JsonProperty("duracao") String duracao,
        @JsonProperty("tempoLocacao") Integer tempoLocacao,
        @JsonProperty("multaTipo") String multaTipo,
        @JsonProperty("fidelidade") Integer fidelidade,
        @JsonProperty("multaPct") BigDecimal multaPct,
        @JsonProperty("resp") String resp,
        @JsonProperty("seguro") String seguro,
        @JsonProperty("ciclo") String ciclo,
        @JsonProperty("pagamento") String pagamento,
        @JsonProperty("criadoEm") LocalDateTime criadoEm,
        @JsonProperty("criadoPor") String criadoPor,
        @JsonProperty("numero") String numero,
        @JsonProperty("email") String email,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("aprovada") Boolean aprovada,
        @JsonProperty("ctAssinado") Boolean ctAssinado,
        @JsonProperty("equipsExtra") Object equipsExtra,
        @JsonProperty("temSeguro") String temSeguro,
        @JsonProperty("manutTipo") String manutTipo,
        @JsonProperty("incluirTurnos") Boolean incluirTurnos,
        @JsonProperty("emitente") String emitente,
        @JsonProperty("frasesExcluidas") Object frasesExcluidas,
        @JsonProperty("frasesPersonalizadas") Object frasesPersonalizadas,
        @JsonProperty("clausula") String clausula,
        @JsonProperty("emitenteCnpj") String emitenteCnpj,
        @JsonProperty("emitenteCidade") String emitenteCidade,
        @JsonProperty("desmobilValor") BigDecimal desmobilValor,
        @JsonProperty("placa") String placa) {}
