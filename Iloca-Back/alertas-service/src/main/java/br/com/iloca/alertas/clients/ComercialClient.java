package br.com.iloca.alertas.clients;

import br.com.iloca.alertas.common.pendencia.PendenciasDTO;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.client.annotation.Client;

import java.util.List;

@Client(id = "comercial")
public interface ComercialClient {

    @Get("/alertas-comercial/medicoes")
    List<PendenciasDTO.MedicaoAGerar> ciclos(@Header("Authorization") String authorization);

    @Get("/alertas-comercial/contratos")
    List<PendenciasDTO.Contrato> contratos(@Header("Authorization") String authorization);
}
