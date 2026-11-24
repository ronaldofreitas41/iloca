package br.com.iloca.iam.auth;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

class TokenServiceTest {

    @Test
    void sessaoExpiraUmaHoraDepoisDoLogin() {
        Instant agora = Instant.parse("2026-11-19T17:30:00Z");
        TokenService service = new TokenService(null, ZoneId.of("America/Sao_Paulo"), Clock.fixed(agora, ZoneId.of("UTC")));
        assertThat(service.expiracao()).isEqualTo(agora.plusSeconds(3600));
    }
}
