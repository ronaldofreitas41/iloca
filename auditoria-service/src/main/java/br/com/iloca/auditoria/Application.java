package br.com.iloca.auditoria;

import io.micronaut.runtime.Micronaut;

/** auditoria-service — trilha de auditoria (apenas consome eventos). */
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
