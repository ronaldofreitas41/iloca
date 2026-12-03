package br.com.iloca.shared.error;

import io.micronaut.data.exceptions.DataAccessException;
import io.micronaut.http.HttpRequest;
import io.micronaut.http.HttpResponse;
import io.micronaut.http.annotation.Produces;
import io.micronaut.http.server.exceptions.ExceptionHandler;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Violações de integridade (duplicado, vínculo) viram 409 sem vazar detalhes do banco. */
@Produces
@Singleton
public class DataExceptionHandler implements ExceptionHandler<DataAccessException, HttpResponse<ErroResponse>> {

    private static final Logger LOG = LoggerFactory.getLogger(DataExceptionHandler.class);

    @Override
    public HttpResponse<ErroResponse> handle(HttpRequest request, DataAccessException e) {
        LOG.warn("Erro de acesso a dados: {}", e.getMessage());
        HttpResponse<ErroResponse> especifica = ErrosDoBanco.responder(e);
        if (especifica != null) return especifica;
        return HttpResponse.<ErroResponse>status(io.micronaut.http.HttpStatus.CONFLICT)
                .body(new ErroResponse("Operação não permitida: valor duplicado ou registro vinculado a outros."));
    }
}
