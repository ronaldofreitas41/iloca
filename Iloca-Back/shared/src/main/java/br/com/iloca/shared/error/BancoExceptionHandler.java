package br.com.iloca.shared.error;

import io.micronaut.http.HttpRequest;
import io.micronaut.http.HttpResponse;
import io.micronaut.http.annotation.Produces;
import io.micronaut.http.server.exceptions.ExceptionHandler;
import jakarta.inject.Singleton;
import org.hibernate.JDBCException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Erros que o Hibernate só lança ao gravar no fim da transação (texto longo demais, número fora do
 * limite, duplicado) não passam pelo repositório e viravam 500.
 */
@Produces
@Singleton
public class BancoExceptionHandler implements ExceptionHandler<JDBCException, HttpResponse<ErroResponse>> {

    private static final Logger LOG = LoggerFactory.getLogger(BancoExceptionHandler.class);

    @Override
    public HttpResponse<ErroResponse> handle(HttpRequest request, JDBCException e) {
        HttpResponse<ErroResponse> resposta = ErrosDoBanco.responder(e);
        if (resposta != null) {
            LOG.warn("Dado recusado pelo banco em {} {}: {}", request.getMethodName(), request.getPath(), e.getMessage());
            return resposta;
        }
        LOG.error("Erro no banco em {} {}", request.getMethodName(), request.getPath(), e);
        return HttpResponse.<ErroResponse>serverError().body(new ErroResponse("Erro interno ao acessar o banco de dados."));
    }
}
