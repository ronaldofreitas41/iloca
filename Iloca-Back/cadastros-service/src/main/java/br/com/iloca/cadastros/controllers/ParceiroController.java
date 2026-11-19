package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.parceiro.ParceiroRequestDTO;
import br.com.iloca.cadastros.common.parceiro.ParceiroResponseDTO;
import br.com.iloca.cadastros.services.ParceiroService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/parceiros")
@Tag(name = "Parceiro")
public class ParceiroController {

    private final ParceiroService service;

    public ParceiroController(ParceiroService service) {
        this.service = service;
    }

    @Get
    public Pagina<ParceiroResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ParceiroResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public ParceiroResponseDTO criar(Authentication auth, @Body ParceiroRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ParceiroResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body ParceiroRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ParceiroResponseDTO editar(Authentication auth, @PathVariable Long id, @Body ParceiroRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
