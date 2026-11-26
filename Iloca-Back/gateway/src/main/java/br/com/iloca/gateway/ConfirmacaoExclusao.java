package br.com.iloca.gateway;

import io.micronaut.http.HttpHeaders;
import io.micronaut.http.HttpStatus;
import io.micronaut.json.JsonMapper;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;

/**
 * Toda exclusão exige a senha do próprio usuário, conferida no iam-service (que também limita as tentativas).
 * A senha vem codificada (percent-encoding) no cabeçalho {@value #CABECALHO}.
 */
@Singleton
public class ConfirmacaoExclusao {

    static final String CABECALHO = "X-Confirmacao-Senha";

    private static final Logger LOG = LoggerFactory.getLogger(ConfirmacaoExclusao.class);

    /** Resposta devolvida ao cliente quando a exclusão não pode prosseguir. */
    record Recusa(HttpStatus status, String mensagem) {}

    private final HttpClient http = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1).connectTimeout(Duration.ofSeconds(5)).build();
    private final GatewayRoutes routes;
    private final JsonMapper json;

    public ConfirmacaoExclusao(GatewayRoutes routes, JsonMapper json) {
        this.routes = routes;
        this.json = json;
    }

    Optional<Recusa> conferir(String authorization, String senhaCodificada) {
        if (senhaCodificada == null || senhaCodificada.isBlank()) {
            return recusa(HttpStatus.BAD_REQUEST, "Informe a sua senha para confirmar a exclusão.");
        }
        String senha;
        try {
            senha = URLDecoder.decode(senhaCodificada, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return recusa(HttpStatus.BAD_REQUEST, "Senha em formato inválido.");
        }
        try {
            HttpRequest pedido = HttpRequest.newBuilder(URI.create(routes.getRoutes().get("iam") + "/auth/confirmar-senha"))
                    .timeout(Duration.ofSeconds(15))
                    .header(HttpHeaders.CONTENT_TYPE, "application/json")
                    .header(HttpHeaders.AUTHORIZATION, authorization == null ? "" : authorization)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(json.writeValueAsBytes(Map.of("senha", senha))))
                    .build();
            int status = http.send(pedido, HttpResponse.BodyHandlers.discarding()).statusCode();
            if (status == 200) return Optional.empty();
            if (status == 403) return recusa(HttpStatus.FORBIDDEN, "Senha incorreta.");
            if (status == 401) return recusa(HttpStatus.UNAUTHORIZED, "Sessão inválida. Entre novamente.");
            if (status == 429) return recusa(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Aguarde alguns minutos e tente novamente.");
            LOG.error("iam-service respondeu {} ao confirmar a senha", status);
        } catch (IOException e) {
            LOG.error("Falha ao confirmar a senha no iam-service", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return recusa(HttpStatus.SERVICE_UNAVAILABLE, "Não foi possível confirmar a senha agora.");
    }

    private static Optional<Recusa> recusa(HttpStatus status, String mensagem) {
        return Optional.of(new Recusa(status, mensagem));
    }
}
