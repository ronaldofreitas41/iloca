package br.com.iloca.gateway;

import io.micronaut.core.async.publisher.Publishers;
import io.micronaut.http.HttpRequest;
import io.micronaut.http.HttpResponse;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.MutableHttpResponse;
import io.micronaut.http.annotation.RequestFilter;
import io.micronaut.http.annotation.ServerFilter;
import io.micronaut.http.client.ProxyHttpClient;
import io.micronaut.scheduling.TaskExecutors;
import io.micronaut.scheduling.annotation.ExecuteOn;
import org.reactivestreams.Publisher;

import java.net.URI;

/**
 * Roteia a API para o serviço dono do recurso. Aceita dois formatos:
 * - /api/{servico}/{recurso}/...  (ex.: /api/cadastros/clientes) -> remove o prefixo do serviço;
 * - /api/{recurso}/...            (ex.: /api/clientes, formato do front atual) -> serviço do recurso.
 * A autenticação (JWT) já foi validada pelo Micronaut Security antes deste filtro, e cada
 * serviço valida o token de novo: o gateway não é a única barreira.
 */
@ServerFilter("/api/**")
public class ProxyFilter {

    private static final String PREFIX = "/api/";

    private final ProxyHttpClient client;
    private final GatewayRoutes routes;

    public ProxyFilter(ProxyHttpClient client, GatewayRoutes routes) {
        this.client = client;
        this.routes = routes;
    }

    @RequestFilter
    @ExecuteOn(TaskExecutors.BLOCKING)
    public Publisher<MutableHttpResponse<?>> encaminhar(HttpRequest<?> request) {
        String rest = request.getPath().substring(PREFIX.length());
        int slash = rest.indexOf('/');
        String primeiro = slash < 0 ? rest : rest.substring(0, slash);

        // recurso conhecido tem prioridade (ex.: /api/auditoria é o recurso, não o prefixo do serviço auditoria)
        String servicoDoRecurso = routes.getRecursos().get(primeiro);
        String base;
        String caminho;
        if (servicoDoRecurso != null) {
            base = routes.getRoutes().get(servicoDoRecurso);
            caminho = "/" + rest;
        } else {
            base = routes.getRoutes().get(primeiro);
            caminho = slash < 0 ? "/" : rest.substring(slash);
        }
        if (base == null) {
            return Publishers.just(HttpResponse.status(HttpStatus.NOT_FOUND));
        }
        URI destino = URI.create(base);
        String caminhoFinal = caminho;
        return client.proxy(request.mutate().uri(b -> b
                .scheme(destino.getScheme())
                .host(destino.getHost())
                .port(destino.getPort())
                .replacePath(caminhoFinal)));
    }
}
