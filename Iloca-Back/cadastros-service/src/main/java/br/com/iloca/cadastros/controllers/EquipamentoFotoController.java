package br.com.iloca.cadastros.controllers;

import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFotoRequestDTO;
import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFotoResponseDTO;
import br.com.iloca.cadastros.services.EquipamentoFotoService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/equipamento-fotos")
@Tag(name = "EquipamentoFoto")
public class EquipamentoFotoController {

    private final EquipamentoFotoService service;

    public EquipamentoFotoController(EquipamentoFotoService service) {
        this.service = service;
    }

    @Get
    public Pagina<EquipamentoFotoResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public EquipamentoFotoResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public EquipamentoFotoResponseDTO criar(Authentication auth, @Body EquipamentoFotoRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public EquipamentoFotoResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body EquipamentoFotoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public EquipamentoFotoResponseDTO editar(Authentication auth, @PathVariable Long id, @Body EquipamentoFotoRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
