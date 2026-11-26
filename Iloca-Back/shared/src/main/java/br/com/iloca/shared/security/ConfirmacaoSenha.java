package br.com.iloca.shared.security;

import br.com.iloca.shared.error.ApiException;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.client.exceptions.HttpClientResponseException;
import jakarta.inject.Singleton;

/** Operações sensíveis (ex.: acerto de saldo) exigem a senha do próprio usuário logado, conferida no iam-service. */
@Singleton
public class ConfirmacaoSenha {

    private static final org.slf4j.Logger LOG = org.slf4j.LoggerFactory.getLogger(ConfirmacaoSenha.class);

    private final IamClient iam;

    public ConfirmacaoSenha(IamClient iam) {
        this.iam = iam;
    }

    public void exigir(String authorization, String senha) {
        if (senha == null || senha.isBlank()) throw ApiException.invalido("Informe a sua senha para confirmar.");
        try {
            iam.confirmarSenha(authorization, new IamClient.ConfirmarSenha(senha));
        } catch (HttpClientResponseException e) {
            if (e.getStatus() == HttpStatus.FORBIDDEN || e.getStatus() == HttpStatus.UNAUTHORIZED) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Senha incorreta.");
            }
            if (e.getStatus() == HttpStatus.TOO_MANY_REQUESTS) {
                throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Aguarde alguns minutos e tente novamente.");
            }
            LOG.error("iam-service respondeu {}: {}", e.getStatus(), e.getMessage());
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Não foi possível confirmar a senha agora.");
        } catch (RuntimeException e) {
            LOG.error("Falha ao chamar o iam-service", e);
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Serviço de autenticação indisponível.");
        }
    }
}
