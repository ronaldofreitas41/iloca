package br.com.iloca.alertas.clients;

import br.com.iloca.alertas.common.pendencia.PendenciasDTO;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

@Client(id = "operacao")
public interface OperacaoClient {

    @Get("/alertas-operacao/medicoes")
    List<MedicaoLancada> medicoes(@Header("Authorization") String authorization);

    @Serdeable
    record MedicaoLancada(
            @JsonProperty("contratoId") String contratoId,
            @JsonProperty("periodo") String periodo,
            @JsonProperty("data") String data) {}

    @Get("/alertas-operacao/seguros")
    List<PendenciasDTO.Seguro> seguros(@Header("Authorization") String authorization);

    @Get("/alertas-operacao/os-abertas")
    List<PendenciasDTO.OsAberta> osAbertas(@Header("Authorization") String authorization);

    @Get("/alertas-operacao/revisoes")
    List<RevisaoBruta> revisoes(@Header("Authorization") String authorization);

    @Serdeable
    record RevisaoBruta(
            @JsonProperty("id") String id,
            @JsonProperty("equipamentoId") String equipamentoId,
            @JsonProperty("tipo") String tipo,
            @JsonProperty("faltaKm") Double faltaKm,
            @JsonProperty("faltaHr") Double faltaHr,
            @JsonProperty("identificacao") String identificacao) {}
}
