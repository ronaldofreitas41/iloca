package br.com.iloca.shared.security;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/** Planos que o SUPER_ADMIN atribui a uma empresa. O id (nome em minúsculas) é gravado no banco: não renomear. */
public enum PlanoAssinatura {

    /** Avaliação: todas as funções do sistema, menos as extras (IA). A quantidade de usuários é combinada caso a caso. */
    TESTE_GRATIS("Teste grátis", null, FuncaoPlano.Nivel.PRO),
    BASICO_INDIVIDUAL("Básico Individual", 1, FuncaoPlano.Nivel.BASICO),
    BASICO("Básico", 2, FuncaoPlano.Nivel.BASICO),
    ESSENCIAL("Essencial", 4, FuncaoPlano.Nivel.ESSENCIAL),
    PRO("Pro", 10, FuncaoPlano.Nivel.PRO);

    private final String rotulo;
    private final Integer usuariosInclusos;
    private final FuncaoPlano.Nivel nivel;

    PlanoAssinatura(String rotulo, Integer usuariosInclusos, FuncaoPlano.Nivel nivel) {
        this.rotulo = rotulo;
        this.usuariosInclusos = usuariosInclusos;
        this.nivel = nivel;
    }

    public String id() { return name().toLowerCase(Locale.ROOT); }

    public String rotulo() { return rotulo; }

    public Integer usuariosInclusos() { return usuariosInclusos; }

    /** Ids das funções incluídas no plano. */
    public List<String> funcoes() {
        return Arrays.stream(FuncaoPlano.values()).filter(f -> f.nivel().compareTo(nivel) <= 0).map(FuncaoPlano::id).toList();
    }

    public static Optional<PlanoAssinatura> de(String id) {
        return Arrays.stream(values()).filter(p -> p.id().equals(id)).findFirst();
    }
}
