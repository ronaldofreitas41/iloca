package br.com.iloca.alertas;

import io.micronaut.runtime.Micronaut;

/** alertas-service — gestão à vista: pendências, prazos, remarcações, vencimentos. */
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
