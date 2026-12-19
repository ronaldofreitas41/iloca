package br.com.iloca.shared.security;

import java.util.List;

/**
 * Blocos da Gestão à vista que o ADMIN pode bloquear por usuário. A chave guardada é a do BLOQUEIO:
 * quem não a tem continua vendo o bloco (usuários antigos não perdem nada).
 */
public final class BlocosPendencias {

    public static final List<String> BLOCOS = List.of("manuais", "medicoes", "ajudas", "revisoes", "romaneios", "os");

    private BlocosPendencias() {}

    public static String bloqueio(String bloco) {
        return "pendencias:bloq_" + bloco;
    }

    public static boolean liberado(Sessao s, String bloco) {
        return s.admin() || !s.permissoes().contains(bloqueio(bloco));
    }
}
