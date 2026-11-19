package br.com.iloca.gateway;

import io.micronaut.context.annotation.ConfigurationProperties;

import java.util.HashMap;
import java.util.Map;

/** routes: "serviço" -> URL base; recursos: "primeiro segmento da rota" -> "serviço" (compatibilidade com /api/clientes). */
@ConfigurationProperties("iloca.gateway")
public class GatewayRoutes {

    private Map<String, String> routes = new HashMap<>();
    private Map<String, String> recursos = new HashMap<>();

    public Map<String, String> getRoutes() {
        return routes;
    }

    public void setRoutes(Map<String, String> routes) {
        this.routes = routes;
    }

    public Map<String, String> getRecursos() {
        return recursos;
    }

    public void setRecursos(Map<String, String> recursos) {
        this.recursos = recursos;
    }
}
