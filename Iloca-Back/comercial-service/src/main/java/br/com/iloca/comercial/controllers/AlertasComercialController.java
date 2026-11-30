package br.com.iloca.comercial.controllers;

import br.com.iloca.comercial.services.AlertasComercialService;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

/** Consumido pelo alertas-service (painel Gestão à vista). */
@Controller("/alertas-comercial")
@Tag(name = "Alertas")
public class AlertasComercialController {

    private final AlertasComercialService service;

    public AlertasComercialController(AlertasComercialService service) {
        this.service = service;
    }

    @Get("/medicoes")
    public List<AlertasComercialService.Ciclo> ciclos(Authentication auth) {
        return service.ciclos(Sessao.de(auth));
    }

    @Get("/contratos")
    public List<AlertasComercialService.ContratoAVencer> contratos(Authentication auth) {
        return service.contratos(Sessao.de(auth));
    }
}
