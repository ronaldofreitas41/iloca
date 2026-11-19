package br.com.iloca.alertas.clients;

import br.com.iloca.alertas.common.pendencia.PendenciasDTO;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;
import java.util.Map;

/** O token do usuário é repassado: o cadastros revalida tenant e permissão em cada chamada. */
@Client(id = "cadastros")
public interface CadastrosClient {

    @Get("/alertas-cadastros/documentos")
    List<PendenciasDTO.Documento> documentos(@Header("Authorization") String authorization);

    @Get("/alertas-cadastros/pneus")
    Pneus pneus(@Header("Authorization") String authorization);

    @Get("/equipamentos")
    Map<String, Object> equipamentos(@Header("Authorization") String authorization);

    @Serdeable
    record Pneus(
            @JsonProperty("pneus") List<PendenciasDTO.PendenciaPneu> pneus,
            @JsonProperty("romaneios") List<PendenciasDTO.Romaneio> romaneios) {}
}
