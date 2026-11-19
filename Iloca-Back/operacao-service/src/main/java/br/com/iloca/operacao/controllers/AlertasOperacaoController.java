package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.services.AlertasOperacaoService;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

/** Consumido pelo alertas-service (painel Gestão à vista). */
@Controller("/alertas-operacao")
@Tag(name = "Alertas")
public class AlertasOperacaoController {

    private final AlertasOperacaoService service;

    public AlertasOperacaoController(AlertasOperacaoService service) {
        this.service = service;
    }

    @Get("/seguros")
    public List<AlertasOperacaoService.Seguro> seguros(Authentication auth) {
        return service.seguros(Sessao.de(auth));
    }

    @Get("/revisoes")
    public List<AlertasOperacaoService.Revisao> revisoes(Authentication auth) {
        return service.revisoes(Sessao.de(auth));
    }
}
