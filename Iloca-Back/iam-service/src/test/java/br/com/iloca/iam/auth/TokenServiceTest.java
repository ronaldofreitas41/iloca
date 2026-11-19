package br.com.iloca.iam.auth;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

class TokenServiceTest {

    private static final ZoneId SP = ZoneId.of("America/Sao_Paulo");

    private TokenService em(String instanteUtc) {
        return new TokenService(null, SP, Clock.fixed(Instant.parse(instanteUtc), ZoneId.of("UTC")));
    }

    @Test
    void sessaoExpiraNaProximaMeiaNoiteDoFusoConfigurado() {
        // 14:30 em São Paulo (17:30Z) -> expira 00:00 do dia seguinte em São Paulo (03:00Z)
        assertThat(em("2026-11-19T17:30:00Z").proximaMeiaNoite()).isEqualTo(Instant.parse("2026-11-20T03:00:00Z"));
    }

    @Test
    void loginLogoAposAMeiaNoiteValeOdiaTodo() {
        // 00:00:05 em São Paulo (03:00:05Z) -> vale até 00:00 do dia seguinte
        assertThat(em("2026-11-19T03:00:05Z").proximaMeiaNoite()).isEqualTo(Instant.parse("2026-11-20T03:00:00Z"));
    }

    @Test
    void loginPertoDaMeiaNoiteExpiraEmSegundos() {
        // 23:59:50 em São Paulo (02:59:50Z do dia seguinte) -> expira em 10 s
        Instant agora = Instant.parse("2026-11-20T02:59:50Z");
        assertThat(em(agora.toString()).proximaMeiaNoite()).isEqualTo(agora.plusSeconds(10));
    }

    @Test
    void viradaDeMesEAno() {
        assertThat(em("2026-12-31T20:00:00Z").proximaMeiaNoite()).isEqualTo(Instant.parse("2027-01-01T03:00:00Z"));
    }

    @Test
    void naoUsaOFusoDoServidor() {
        // mesmo instante em outro fuso muda o resultado: a regra é do fuso configurado, não da máquina
        TokenService utc = new TokenService(null, ZoneId.of("UTC"), Clock.fixed(Instant.parse("2026-11-19T17:30:00Z"), ZoneId.of("UTC")));
        assertThat(utc.proximaMeiaNoite()).isEqualTo(Instant.parse("2026-11-20T00:00:00Z"));
    }
}
