package br.com.iloca.financeiro.clients;

import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.annotation.PathVariable;
import io.micronaut.http.annotation.Post;
import io.micronaut.http.client.annotation.Client;

import java.util.Map;

/** Ação sobre a medição de origem de uma conta a receber (o token do usuário é repassado: a operação revalida tenant e permissão). */
@Client(id = "operacao")
public interface OperacaoClient {

    @Post("/medicoes/{id}/acao")
    HttpStatus acaoMedicao(@Header("Authorization") String authorization, @PathVariable Long id, @Body Map<String, Object> corpo);
}
