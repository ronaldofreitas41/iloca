package br.com.iloca.iam.common.empresa;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

@Serdeable
public record PlanosCatalogoDTO(@JsonProperty("planos") List<Plano> planos, @JsonProperty("funcoes") List<Funcao> funcoes) {

    @Serdeable
    public record Plano(
            @JsonProperty("id") String id,
            @JsonProperty("nome") String nome,
            @JsonProperty("usuarios_inclusos") Integer usuariosInclusos,
            @JsonProperty("funcoes") List<String> funcoes,
            /** false = plano de tabela, definido no sistema: não se edita nem exclui. */
            @JsonProperty("personalizado") boolean personalizado,
            /** Quantas empresas estão neste plano. */
            @JsonProperty("empresas") long empresas) {}

    @Serdeable
    public record Funcao(
            @JsonProperty("id") String id,
            @JsonProperty("nome") String nome,
            @JsonProperty("grupo") String grupo,
            /** false = ainda sem tela no sistema. */
            @JsonProperty("disponivel") boolean disponivel) {}
}
