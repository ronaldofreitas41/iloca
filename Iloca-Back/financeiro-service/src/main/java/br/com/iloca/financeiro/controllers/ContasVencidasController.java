package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.despesa.ContasVencidasDTO;
import br.com.iloca.financeiro.services.ContasVencidasService;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/contas-vencidas")
@Tag(name = "Contas a vencer")
public class ContasVencidasController {

    private final ContasVencidasService service;

    public ContasVencidasController(ContasVencidasService service) {
        this.service = service;
    }

    @Get
    public ContasVencidasDTO consultar(Authentication auth) {
        return service.consultar(Sessao.de(auth));
    }
}
