package br.com.iloca.shared.error;

import io.micronaut.http.HttpRequest;
import io.micronaut.http.HttpResponse;
import io.micronaut.http.annotation.Produces;
import io.micronaut.http.server.exceptions.ExceptionHandler;
import jakarta.inject.Singleton;

@Produces
@Singleton
public class ApiExceptionHandler implements ExceptionHandler<ApiException, HttpResponse<ErroResponse>> {

    @Override
    public HttpResponse<ErroResponse> handle(HttpRequest request, ApiException e) {
        return HttpResponse.<ErroResponse>status(e.getStatus()).body(new ErroResponse(e.getMessage()));
    }
}
