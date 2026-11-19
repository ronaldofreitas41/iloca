package br.com.iloca.iam.auth;

import at.favre.lib.crypto.bcrypt.BCrypt;
import br.com.iloca.shared.error.ApiException;

public final class Senhas {

    private Senhas() {}

    public static String hash(String senha) {
        return BCrypt.withDefaults().hashToString(12, senha.toCharArray());
    }

    public static boolean confere(String senha, String hash) {
        return senha != null && hash != null && BCrypt.verifyer().verify(senha.toCharArray(), hash).verified;
    }

    /** Política mínima: 8 caracteres, com letra e número. */
    public static void validarForca(String senha) {
        if (senha == null || senha.length() < 8 || senha.chars().noneMatch(Character::isLetter)
                || senha.chars().noneMatch(Character::isDigit)) {
            throw ApiException.invalido("A senha deve ter ao menos 8 caracteres, com letras e números.");
        }
    }
}
