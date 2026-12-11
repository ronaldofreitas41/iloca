package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.services.RelatorioCadastrosService;
import br.com.iloca.shared.report.Relatorio;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.core.annotation.Nullable;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.QueryValue;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/relatorios-cadastros")
@Tag(name = "Relatórios")
public class RelatorioCadastrosController {

    private final RelatorioCadastrosService service;

    public RelatorioCadastrosController(RelatorioCadastrosService service) {
        this.service = service;
    }

    /** tipo: estoque | estoque-sem-custo | pneus-estoque | pneus (inicio/fim só para pneus). */
    @Get
    public Relatorio gerar(Authentication auth, @QueryValue String tipo, @Nullable @QueryValue String inicio, @Nullable @QueryValue String fim) {
        return service.gerar(Sessao.de(auth), tipo, inicio, fim);
    }
}
