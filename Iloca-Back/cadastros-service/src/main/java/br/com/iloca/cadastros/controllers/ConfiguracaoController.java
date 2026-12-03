package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.configuracao.ConfiguracaoRequestDTO;
import br.com.iloca.cadastros.common.configuracao.ConfiguracaoResponseDTO;
import br.com.iloca.cadastros.services.ConfiguracaoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

import br.com.iloca.cadastros.common.configuracao.ConsultasDTO;

@Controller("/configuracoes")
@Tag(name = "Configuracao")
public class ConfiguracaoController {

    private final ConfiguracaoService service;

    public ConfiguracaoController(ConfiguracaoService service) {
        this.service = service;
    }

    @Get
    public Pagina<ConfiguracaoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/consultas")
    public ConsultasDTO consultas(Authentication auth) {
        return service.consultas(Sessao.de(auth));
    }

    @Put("/consultas")
    public ConsultasDTO salvarConsultas(Authentication auth, @Body ConsultasDTO body) {
        return service.salvarConsultas(Sessao.de(auth), body);
    }

    @Get("/{id}")
    public ConfiguracaoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ConfiguracaoResponseDTO criar(Authentication auth, @Body ConfiguracaoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ConfiguracaoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body ConfiguracaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ConfiguracaoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body ConfiguracaoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
