package br.com.iloca.financeiro.services;

import br.com.iloca.shared.error.ApiException;

final class Motivos {
    private Motivos() {}

    /** Operações que alteram dinheiro exigem justificativa para a auditoria. */
    static String exigir(String motivo) {
        String texto = motivo == null ? "" : motivo.trim();
        if (texto.length() < 5) throw ApiException.invalido("Informe o motivo (mínimo 5 caracteres) para a auditoria.");
        return texto;
    }
}
