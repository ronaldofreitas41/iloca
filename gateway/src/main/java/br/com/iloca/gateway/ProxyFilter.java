package br.com.iloca.gateway;

import io.micronaut.core.async.publisher.Publishers;
import io.micronaut.http.HttpRequest;
import io.micronaut.http.HttpResponse;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.MutableHttpResponse;
import io.micronaut.http.annotation.Filter;
import io.micronaut.http.client.ProxyHttpClient;
import io.micronaut.http.filter.OncePerRequestHttpServerFilter;
import io.micronaut.http.filter.ServerFilterChain;
import org.reactivestreams.Publisher;

import java.net.URI;

/**
 * Roteia /api/{servico}/** para o serviço correspondente, removendo o prefixo.
 * Ex.: GET /api/cadastros/clientes -> GET {cadastros}/clientes
 * A autenticação (JWT) já foi validada pelo Micronaut Security antes deste filtro.
 */
@Filter("/api/**")
public class ProxyFilter extends OncePerRequestHttpServerFilter {

    private static final String PREFIX = "/api/";

    private final ProxyHttpClient client;
    private final GatewayRoutes routes;

    public ProxyFilter(ProxyHttpClient client, GatewayRoutes routes) {
        this.client = client;
        this.routes = routes;
    }

    @Override
    protected Publisher<MutableHttpResponse<?>> doFilterOnce(HttpRequest<?> request, ServerFilterChain chain) {
        String rest = request.getPath().substring(PREFIX.length());
        int slash = rest.indexOf('/');
        String service = slash < 0 ? rest : rest.substring(0, slash);
        String downstreamPath = slash < 0 ? "/" : rest.substring(slash);

        String base = routes.getRoutes().get(service);
        if (base == null) {
            return Publishers.just(HttpResponse.status(HttpStatus.NOT_FOUND));
        }
        URI target = URI.create(base);
        return client.proxy(request.mutate().uri(b -> b
                .scheme(target.getScheme())
                .host(target.getHost())
                .port(target.getPort())
                .replacePath(downstreamPath)));
    }
}
