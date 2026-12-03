package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.services.RelatorioFinanceiroService;
import br.com.iloca.shared.report.Relatorio;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.core.annotation.Nullable;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.QueryValue;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/relatorios-financeiro")
@Tag(name = "Relatórios")
public class RelatorioFinanceiroController {

    private final RelatorioFinanceiroService service;

    public RelatorioFinanceiroController(RelatorioFinanceiroService service) {
        this.service = service;
    }

    /** tipo: a-pagar | a-receber | pagar-receber | lucro-empresa | clientes | parceiros | despesa-placa; inicio/fim: AAAA-MM-DD; placa (opcional, só em despesa-placa). */
    @Get
    public Relatorio gerar(Authentication auth, @QueryValue String tipo, @Nullable @QueryValue String inicio, @Nullable @QueryValue String fim,
                           @Nullable @QueryValue String placa) {
        return service.gerar(Sessao.de(auth), tipo, inicio, fim, placa);
    }
}
