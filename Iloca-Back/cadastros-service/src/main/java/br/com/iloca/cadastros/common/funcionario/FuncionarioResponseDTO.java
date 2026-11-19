package br.com.iloca.cadastros.common.funcionario;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Serdeable
public record FuncionarioResponseDTO(
        @JsonProperty("id") Long id,
        @JsonProperty("nome") String nome,
        @JsonProperty("cpf") String cpf,
        @JsonProperty("rg") String rg,
        @JsonProperty("cnh") String cnh,
        @JsonProperty("cnh_validade") LocalDate cnhValidade,
        @JsonProperty("endereco") String endereco,
        @JsonProperty("cargo") String cargo,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("nascimento") LocalDate nascimento,
        @JsonProperty("emergencia_nome") String emergenciaNome,
        @JsonProperty("emergencia_tel") String emergenciaTel,
        @JsonProperty("clt_num") String cltNum,
        @JsonProperty("pis") String pis,
        @JsonProperty("admissao") LocalDate admissao,
        @JsonProperty("salario") BigDecimal salario,
        @JsonProperty("beneficio") BigDecimal beneficio,
        @JsonProperty("seguro_valor") BigDecimal seguroValor,
        @JsonProperty("seguro_vig") LocalDate seguroVig,
        @JsonProperty("seguro_seguradora") String seguroSeguradora,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("arqs") Object arqs,
        @JsonProperty("observacao") String observacao,
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm) {}
