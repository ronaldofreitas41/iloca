package br.com.iloca.operacao.clients;

import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.annotation.PathVariable;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.serde.annotation.Serdeable;

/** Consulta síncrona (somente leitura) ao financeiro. O token do usuário é repassado: o financeiro revalida o tenant. */
@Client(id = "financeiro")
public interface FinanceiroClient {

    @Get("/lancamentos-medicao/{medicaoId}/baixas")
    Baixas baixas(@Header("Authorization") String authorization, @PathVariable Long medicaoId);

    @Serdeable
    record Baixas(boolean recebimento_baixado, boolean pagamento_baixado) {}
}
