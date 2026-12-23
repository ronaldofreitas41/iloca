package br.com.iloca.operacao.clients;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.http.annotation.*;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.serde.annotation.Serdeable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Estoque de pneus a partir da OS e leituras da frota. O token do usuário é repassado: o cadastros revalida o tenant. */
@Client(id = "cadastros")
public interface CadastrosClient {

    @Get("/equipamentos/{id}")
    Map<String, Object> equipamento(@Header("Authorization") String authorization, @PathVariable Long id);

    @Get("/equipamentos/leituras")
    List<Leitura> leituras(@Header("Authorization") String authorization);

    @Serdeable
    record Leitura(Long id, BigDecimal km, BigDecimal hr) {}

    @Put("/pneus/os/{osId}")
    void gravarPneusDaOs(@Header("Authorization") String authorization, @PathVariable String osId, @Body PneusDaOs corpo);

    @Delete("/pneus/os/{osId}")
    void excluirPneusDaOs(@Header("Authorization") String authorization, @PathVariable String osId);

    @Serdeable
    record PneusDaOs(@JsonProperty("os_num") String osNum, @JsonProperty("placa") String placa,
                     @JsonProperty("pneu_ids") List<String> pneuIds, @JsonProperty("anteriores") List<String> anteriores) {}
}
