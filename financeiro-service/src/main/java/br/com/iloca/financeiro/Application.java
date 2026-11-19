package br.com.iloca.financeiro;

import io.micronaut.runtime.Micronaut;

/** financeiro-service — contas a receber/pagar, fluxo de caixa, financiamentos, ajudas de motorista. */
public class Application {

    public static void main(String[] args) {
        Micronaut.run(Application.class, args);
    }
}
