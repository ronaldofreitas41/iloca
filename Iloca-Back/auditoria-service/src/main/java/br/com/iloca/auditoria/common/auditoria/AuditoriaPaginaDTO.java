package br.com.iloca.auditoria.common.auditoria;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Página da trilha com os valores possíveis dos filtros (usuário, módulo e ação) para montar os seletores da tela. */
@Serdeable
public record AuditoriaPaginaDTO(
        @JsonProperty("data") List<AuditoriaResponseDTO> data,
        @JsonProperty("total") long total,
        @JsonProperty("pagina") int pagina,
        @JsonProperty("limite") int limite,
        @JsonProperty("filtros") Filtros filtros) {

    @Serdeable
    public record Filtros(
            @JsonProperty("usuarios") List<String> usuarios,
            @JsonProperty("modulos") List<String> modulos,
            @JsonProperty("acoes") List<String> acoes) {}
}
