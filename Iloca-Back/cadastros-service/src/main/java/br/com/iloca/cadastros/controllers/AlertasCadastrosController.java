package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.services.AlertasCadastrosService;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

/** Consumido pelo alertas-service (painel Gestão à vista). */
@Controller("/alertas-cadastros")
@Tag(name = "Alertas")
public class AlertasCadastrosController {

    private final AlertasCadastrosService service;

    public AlertasCadastrosController(AlertasCadastrosService service) {
        this.service = service;
    }

    @Get("/documentos")
    public List<AlertasCadastrosService.Documento> documentos(Authentication auth) {
        return service.documentos(Sessao.de(auth));
    }

    @Get("/pneus")
    public AlertasCadastrosService.Pneus pneus(Authentication auth) {
        return service.pneus(Sessao.de(auth));
    }
}
