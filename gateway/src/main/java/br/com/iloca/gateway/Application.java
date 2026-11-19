package br.com.iloca.gateway;

import io.micronaut.runtime.Micronaut;

/** gateway — API Gateway/BFF: valida JWT (Keycloak), CORS e roteia para os serviços. */
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
