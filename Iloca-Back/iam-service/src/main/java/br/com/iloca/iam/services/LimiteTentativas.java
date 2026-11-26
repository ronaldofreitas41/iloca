package br.com.iloca.iam.services;

import br.com.iloca.iam.repositories.LoginTentativaRepository;
import br.com.iloca.shared.error.ApiException;
import io.micronaut.http.HttpStatus;
import jakarta.inject.Singleton;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;

/**
 * Proteção contra força bruta nas rotas que conferem senha. Depois de {@value #MAX_FALHAS} falhas em
 * {@value #JANELA_MINUTOS} minutos para o mesmo login (ou {@value #MAX_FALHAS_IP} vindas do mesmo IP),
 * novas tentativas recebem 429 sem que a senha seja conferida.
 *
 * As falhas ficam em login_tentativas. As tentativas ainda em andamento também contam, para que várias
 * requisições simultâneas não passem juntas pelo limite (vale para uma instância do iam-service).
 */
@Singleton
public class LimiteTentativas {

    static final int MAX_FALHAS = 5;
    static final int MAX_FALHAS_IP = 30;
    static final int JANELA_MINUTOS = 15;

    private final LoginTentativaRepository tentativas;
    private final Map<String, Integer> emAndamento = new HashMap<>();

    public LimiteTentativas(LoginTentativaRepository tentativas) {
        this.tentativas = tentativas;
    }

    /**
     * Executa a conferência de senha se ainda houver tentativas disponíveis. A ação deve gravar a falha em uma
     * transação já confirmada quando retornar (ou lançar erro).
     *
     * @param ip origem da requisição; nulo quando desconhecida (aí só vale o limite por login)
     */
    public <T> T executar(String login, String ip, Supplier<T> acao) {
        reservar(login, ip);
        try {
            return acao.get();
        } finally {
            liberar(login, ip);
        }
    }

    private synchronized void reservar(String login, String ip) {
        LocalDateTime desde = LocalDateTime.now().minusMinutes(JANELA_MINUTOS);
        long doLogin = tentativas.countByLoginAndSucessoAndCriadoEmGreaterThan(login, false, desde);
        boolean excedeu = doLogin + emAndamento.getOrDefault("login:" + login, 0) >= MAX_FALHAS;
        if (!excedeu && ip != null) {
            long doIp = tentativas.countByIpAndSucessoAndCriadoEmGreaterThan(ip, false, desde);
            excedeu = doIp + emAndamento.getOrDefault("ip:" + ip, 0) >= MAX_FALHAS_IP;
        }
        if (excedeu) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas. Aguarde " + JANELA_MINUTOS + " minutos e tente novamente.");
        }
        emAndamento.merge("login:" + login, 1, Integer::sum);
        if (ip != null) emAndamento.merge("ip:" + ip, 1, Integer::sum);
    }

    private synchronized void liberar(String login, String ip) {
        emAndamento.computeIfPresent("login:" + login, (k, n) -> n > 1 ? n - 1 : null);
        if (ip != null) emAndamento.computeIfPresent("ip:" + ip, (k, n) -> n > 1 ? n - 1 : null);
    }
}
