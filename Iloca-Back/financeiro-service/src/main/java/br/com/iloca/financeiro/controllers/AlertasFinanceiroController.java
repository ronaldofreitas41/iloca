package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.services.AlertasFinanceiroService;
import br.com.iloca.shared.crud.Ok;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.Body;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.Post;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

import java.util.List;

/** Consumido pelo alertas-service (painel Gestão à vista). */
@Controller("/alertas-financeiro")
@Tag(name = "Alertas")
public class AlertasFinanceiroController {

    private final AlertasFinanceiroService service;

    public AlertasFinanceiroController(AlertasFinanceiroService service) {
        this.service = service;
    }

    @Get("/ajudas")
    public List<AlertasFinanceiroService.Ajuda> ajudas(Authentication auth) {
        return service.listar(Sessao.de(auth));
    }

    /** { "acao": "confirmar_ajuda" | "recusar_ajuda" | "desfazer_ajuda", "ajudaId": ..., "mes": "2026-01" } */
    @Post("/ajudas/acao")
    public Ok acao(Authentication auth, @Body AlertasFinanceiroService.AcaoAjuda body) {
        return service.executar(Sessao.de(auth), body);
    }
}
