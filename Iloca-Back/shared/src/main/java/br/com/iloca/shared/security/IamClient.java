package br.com.iloca.shared.security;

import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Header;
import io.micronaut.http.annotation.Post;
import io.micronaut.http.client.annotation.Client;
import io.micronaut.serde.annotation.Serdeable;

/** Cliente do iam-service (micronaut.http.services.iam.url) usado só para confirmar a senha do próprio usuário. */
@Client(id = "iam")
public interface IamClient {

    @Post("/auth/confirmar-senha")
    HttpStatus confirmarSenha(@Header("Authorization") String authorization, @Body ConfirmarSenha body);

    @Serdeable
    record ConfirmarSenha(String senha) {}
}
