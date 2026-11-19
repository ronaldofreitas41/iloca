package br.com.iloca.iam;

import io.micronaut.runtime.Micronaut;

/** iam-service — usuários, perfis, permissões por módulo, empresas do grupo. */
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
