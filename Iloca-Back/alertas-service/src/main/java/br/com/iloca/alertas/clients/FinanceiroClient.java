package br.com.iloca.alertas.clients;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.annotation.Post;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

@Client(id = "financeiro")
public interface FinanceiroClient {

    @Get("/alertas-financeiro/ajudas")
    List<AjudaPendente> ajudas(@Header("Authorization") String authorization);

    @Post("/alertas-financeiro/ajudas/acao")
    void acaoAjuda(@Header("Authorization") String authorization, @Body AcaoAjuda body);

    @Serdeable
    record AjudaPendente(
            @JsonProperty("ajudaId") String ajudaId,
            @JsonProperty("mes") String mes,
            @JsonProperty("vencimento") String vencimento,
            @JsonProperty("diasParaVencer") Long diasParaVencer,
            @JsonProperty("motorista") String motorista,
            @JsonProperty("empresa") String empresa,
            @JsonProperty("placa") String placa,
            @JsonProperty("valor") Double valor,
            @JsonProperty("tipo") String tipo) {}

    @Serdeable
    record AcaoAjuda(
            @JsonProperty("acao") String acao,
            @JsonProperty("ajudaId") Object ajudaId,
            @JsonProperty("mes") String mes) {}
}
