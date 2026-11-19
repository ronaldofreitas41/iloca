package br.com.iloca.iam.auth;

import br.com.iloca.iam.common.usuario.Usuario;
import io.micronaut.context.annotation.Value;
import io.micronaut.security.authentication.Authentication;
import io.micronaut.security.token.generator.TokenGenerator;
import jakarta.inject.Singleton;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Emite o JWT (HS256) com id do usuário, empresa, perfil, permissões e expiração.
 * A sessão dura até a próxima meia-noite (00:00) no fuso configurado: depois disso é preciso entrar de novo.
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

    /** Próxima 00:00 no fuso configurado, a partir de agora. */
    Instant proximaMeiaNoite() {
        ZonedDateTime agora = ZonedDateTime.now(relogio.withZone(fuso));
        return agora.toLocalDate().plusDays(1).atStartOfDay(fuso).toInstant();
    }

    public Emitido emitir(Usuario u, List<String> permissoes) {
        Instant expiraEm = proximaMeiaNoite();
        int segundos = (int) Math.max(1, Duration.between(relogio.instant(), expiraEm).getSeconds());

        Map<String, Object> claims = new HashMap<>();
        claims.put("empresaId", u.getEmpresaId());
        claims.put("perfil", u.getPerfil());
        claims.put("nome", u.getNome());
        claims.put("login", u.getLogin());
        claims.put("permissoes", permissoes);
        Authentication auth = Authentication.build(String.valueOf(u.getId()), List.of(u.getPerfil()), claims);
        String token = generator.generateToken(auth, segundos)
                .orElseThrow(() -> new IllegalStateException("Não foi possível gerar o token."));
        return new Emitido(token, expiraEm);
    }
}
