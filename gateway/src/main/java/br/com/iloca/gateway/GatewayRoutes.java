package br.com.iloca.gateway;

import io.micronaut.context.annotation.ConfigurationProperties;

import java.util.HashMap;
import java.util.Map;

/** Mapa "nome do serviço" -> URL base, configurado em iloca.gateway.routes.*. */
@ConfigurationProperties("iloca.gateway")
public class GatewayRoutes {

    private Map<String, String> routes = new HashMap<>();

    public Map<String, String> getRoutes() {
        return routes;
    }

    public void setRoutes(Map<String, String> routes) {
        this.routes = routes;
    }
}
