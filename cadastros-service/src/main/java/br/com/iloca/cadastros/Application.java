package br.com.iloca.cadastros;

import io.micronaut.runtime.Micronaut;

/** cadastros-service — clientes, parceiros, frota, implementos, funcionários, pneus, estoque. */
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
