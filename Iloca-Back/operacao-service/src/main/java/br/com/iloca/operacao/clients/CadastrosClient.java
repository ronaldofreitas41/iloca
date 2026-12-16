package br.com.iloca.operacao.clients;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.http.annotation.*;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.serde.annotation.Serdeable;

import java.util.List;

/** Estoque de pneus (cadastros) a partir da OS. O token do usuário é repassado: o cadastros revalida o tenant. */
@Client(id = "cadastros")
public interface CadastrosClient {

    @Put("/pneus/os/{osId}")
    void gravarPneusDaOs(@Header("Authorization") String authorization, @PathVariable String osId, @Body PneusDaOs corpo);

    @Delete("/pneus/os/{osId}")
    void excluirPneusDaOs(@Header("Authorization") String authorization, @PathVariable String osId);

    @Serdeable
    record PneusDaOs(@JsonProperty("os_num") String osNum, @JsonProperty("placa") String placa,
                     @JsonProperty("pneu_ids") List<String> pneuIds, @JsonProperty("anteriores") List<String> anteriores) {}
}
