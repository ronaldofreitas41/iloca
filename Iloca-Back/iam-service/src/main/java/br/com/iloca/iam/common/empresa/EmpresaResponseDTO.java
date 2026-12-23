package br.com.iloca.iam.common.empresa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Serdeable
public record EmpresaResponseDTO(
        @JsonProperty("id") Long id,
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
        @JsonProperty("criado_em") LocalDateTime criadoEm,
        @JsonProperty("atualizado_em") LocalDateTime atualizadoEm,
        @JsonProperty("max_usuarios") Integer maxUsuarios,
        @JsonProperty("total_usuarios") Long totalUsuarios,
        @JsonProperty("data_vencimento") LocalDate dataVencimento,
        @JsonProperty("tipo_vencimento") String tipoVencimento,
        /** "principal" (o cliente do sistema) ou "secundaria". */
        @JsonProperty("tipo") String tipo,
        @JsonProperty("cor_texto_rodape") String corTextoRodape,
        @JsonProperty("plano") String plano,
        /** Funções efetivamente liberadas. */
        @JsonProperty("plano_funcoes") List<String> planoFuncoes,
        /** As funções foram ajustadas e não são mais as padrão do plano. */
        @JsonProperty("plano_personalizado") boolean planoPersonalizado) {}
