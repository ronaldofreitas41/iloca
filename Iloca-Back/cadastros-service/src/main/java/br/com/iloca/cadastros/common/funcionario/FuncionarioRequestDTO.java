package br.com.iloca.cadastros.common.funcionario;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */
@Serdeable
public record FuncionarioRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("cpf") String cpf,
        @JsonProperty("rg") String rg,
        @JsonProperty("cnh") String cnh,
        @JsonProperty("cnh_validade") Object cnhValidade,
        @JsonProperty("endereco") String endereco,
        @JsonProperty("cargo") String cargo,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("nascimento") Object nascimento,
        @JsonProperty("emergencia_nome") String emergenciaNome,
        @JsonProperty("emergencia_tel") String emergenciaTel,
        @JsonProperty("clt_num") String cltNum,
        @JsonProperty("pis") String pis,
        @JsonProperty("admissao") Object admissao,
        @JsonProperty("salario") Object salario,
        @JsonProperty("beneficio") Object beneficio,
        @JsonProperty("seguro_valor") Object seguroValor,
        @JsonProperty("seguro_vig") Object seguroVig,
        @JsonProperty("seguro_seguradora") String seguroSeguradora,
        @JsonProperty("fotos") Object fotos,
        @JsonProperty("arqs") Object arqs,
        @JsonProperty("observacao") String observacao,
        @JsonProperty("criado_em") Object criadoEm,
        @JsonProperty("atualizado_em") Object atualizadoEm) {}
