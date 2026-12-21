package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.services.RelatorioOperacaoService;
import br.com.iloca.shared.report.Relatorio;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.core.annotation.Nullable;
import io.micronaut.http.annotation.Controller;
import io.micronaut.http.annotation.Get;
import io.micronaut.http.annotation.QueryValue;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/relatorios-operacao")
@Tag(name = "Relatórios")
public class RelatorioOperacaoController {

    private final RelatorioOperacaoService service;

    public RelatorioOperacaoController(RelatorioOperacaoService service) {
        this.service = service;
    }

    /** tipo: faturamento | lucro-parceiros | resultado-placa | historico-manutencao; inicio/fim: AAAA-MM-DD; placa (opcional, só no histórico de manutenção). */
    @Get
    public Relatorio gerar(Authentication auth, @QueryValue String tipo, @Nullable @QueryValue String inicio, @Nullable @QueryValue String fim,
                           @Nullable @QueryValue String placa) {
        return service.gerar(Sessao.de(auth), tipo, inicio, fim, placa);
    }
}
