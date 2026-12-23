package br.com.iloca.iam.common.empresa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

@Serdeable
public record EmpresaRequestDTO(
        @JsonProperty("nome") String nome,
        @JsonProperty("razao_social") String razaoSocial,
        @JsonProperty("cpf") String cpf,
        @JsonProperty("cnpj") String cnpj,
        @JsonProperty("inscricao_estadual") String inscricaoEstadual,
        @JsonProperty("telefone") String telefone,
        @JsonProperty("email") String email,
        @JsonProperty("endereco") String endereco,
        @JsonProperty("cidade") String cidade,
        @JsonProperty("estado") String estado,
        @JsonProperty("cep") String cep,
        @JsonProperty("ativo") Boolean ativo,
        @JsonProperty("logo") String logo,
        @JsonProperty("cor_primaria") String corPrimaria,
        @JsonProperty("cor_secundaria") String corSecundaria,
        @JsonProperty("max_usuarios") Integer maxUsuarios,
        @JsonProperty("data_vencimento") String dataVencimento,
        @JsonProperty("tipo_vencimento") String tipoVencimento,
        @JsonProperty("cor_texto_rodape") String corTextoRodape,
        @JsonProperty("plano") String plano,
        /** Funções liberadas; ausente = as do plano. Só vale junto com "plano". */
        @JsonProperty("plano_funcoes") List<String> planoFuncoes) {}
