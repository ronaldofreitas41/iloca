package br.com.iloca.operacao.clients;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.util.Json;
import io.micronaut.context.annotation.Value;
import io.micronaut.http.HttpStatus;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * Provedor de IA no formato "chat completions" da OpenAI, que vários oferecem (o padrão é a Groq, com plano gratuito).
 * Trocar de provedor é trocar IA_URL, IA_MODELO e IA_API_KEY. O conteúdo das conversas nunca vai para o log.
 */
@Singleton
public class IaClient {

    private static final Logger LOG = LoggerFactory.getLogger(IaClient.class);
    /** Inclui o raciocínio do modelo, que não aparece na resposta. */
    private static final int MAX_TOKENS = 2000;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final String url;
    private final String chave;
    private final String modelo;
    private final Json json;

    public IaClient(@Value("${iloca.ia.url}") String url, @Value("${iloca.ia.chave:}") String chave,
                    @Value("${iloca.ia.modelo}") String modelo, Json json) {
        this.url = url.replaceAll("/+$", "");
        this.chave = chave == null ? "" : chave.trim();
        this.modelo = modelo;
        this.json = json;
    }

    public boolean configurado() {
        return !chave.isEmpty();
    }

    /** mensagens: [{role, content}]. Devolve o texto da resposta. */
    public String responder(List<Map<String, Object>> mensagens) {
        if (!configurado()) throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "O Mecânico ainda não foi configurado no servidor (falta a chave da IA).");
        String corpo = json.paraTexto(Map.of("model", modelo, "messages", mensagens, "temperature", 0.2, "max_completion_tokens", MAX_TOKENS));
        HttpResponse<String> r;
        try {
            r = http.send(HttpRequest.newBuilder(URI.create(url + "/chat/completions"))
                    .timeout(Duration.ofSeconds(25))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + chave)
                    .POST(HttpRequest.BodyPublishers.ofString(corpo, StandardCharsets.UTF_8)).build(),
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            LOG.error("Falha ao chamar a IA: {}", e.toString());
            throw indisponivel();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw indisponivel();
        }
        Map<?, ?> dados = json.paraObjeto(r.body()) instanceof Map<?, ?> m ? m : Map.of();
        if (r.statusCode() == 429) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "O limite de uso da IA foi atingido. Aguarde um minuto e tente de novo; se continuar, o limite do dia acabou.");
        }
        if (r.statusCode() != 200) {
            // só o código do erro: a mensagem do provedor pode repetir trechos da conversa
            Object codigo = dados.get("error") instanceof Map<?, ?> erro ? erro.get("code") : null;
            LOG.error("IA respondeu {} (código {}, modelo {})", r.statusCode(), codigo, modelo);
            if (r.statusCode() == 401 || r.statusCode() == 403) {
                throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "A chave da IA configurada no servidor é inválida.");
            }
            throw indisponivel();
        }
        String texto = texto(dados);
        if (texto.isEmpty()) {
            LOG.error("IA respondeu sem texto (modelo {})", modelo);
            throw indisponivel();
        }
        return texto;
    }

    private static String texto(Map<?, ?> dados) {
        return dados.get("choices") instanceof List<?> l && !l.isEmpty() && l.get(0) instanceof Map<?, ?> c
                && c.get("message") instanceof Map<?, ?> m && m.get("content") instanceof String s ? s.trim() : "";
    }

    private static ApiException indisponivel() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "O Mecânico não conseguiu responder agora. Tente novamente em instantes.");
    }
}
