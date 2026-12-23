package br.com.iloca.iam.auth;

import br.com.iloca.iam.common.usuario.Usuario;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.context.annotation.Value;
import io.micronaut.security.authentication.Authentication;
import io.micronaut.security.token.generator.TokenGenerator;
import jakarta.inject.Singleton;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Emite o JWT (HS256) com id do usuário, empresa, perfil, permissões e expiração.
 * A sessão dura 1 hora a partir do login: depois disso é preciso entrar de novo.
 */
@Singleton
public class TokenService {

    /** Token emitido e o instante em que expira. */
    public record Emitido(String valor, Instant expiraEm) {}

    private final TokenGenerator generator;
    private final ZoneId fuso;
    private final Clock relogio;

    public TokenService(TokenGenerator generator, @Value("${iloca.jwt.fuso:America/Sao_Paulo}") String fuso) {
        this(generator, ZoneId.of(fuso), Clock.systemUTC());
    }

    TokenService(TokenGenerator generator, ZoneId fuso, Clock relogio) {
        this.generator = generator;
        this.fuso = fuso;
        this.relogio = relogio;
    }

    /** Duração da sessão. */
    static final Duration DURACAO = Duration.ofHours(1);

    /** Instante em que um token emitido agora expira. */
    Instant expiracao() {
        return relogio.instant().plus(DURACAO);
    }

    public Emitido emitir(Usuario u, List<String> permissoes, List<String> bloqueios) {
        Instant expiraEm = expiracao();
        int segundos = (int) Math.max(1, Duration.between(relogio.instant(), expiraEm).getSeconds());

        Map<String, Object> claims = new HashMap<>();
        claims.put("empresaId", u.getEmpresaId());
        claims.put("perfil", u.getPerfil());
        claims.put("nome", u.getNome());
        claims.put("login", u.getLogin());
        claims.put("permissoes", permissoes);
        claims.put(Sessao.CLAIM_BLOQUEIOS, bloqueios); // funções fora do plano da empresa
        Authentication auth = Authentication.build(String.valueOf(u.getId()), List.of(u.getPerfil()), claims);
        String token = generator.generateToken(auth, segundos)
                .orElseThrow(() -> new IllegalStateException("Não foi possível gerar o token."));
        return new Emitido(token, expiraEm);
    }
}
