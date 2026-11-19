package br.com.iloca.financeiro.controllers;

import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotoristaRequestDTO;
import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotoristaResponseDTO;
import br.com.iloca.financeiro.services.AjudaMotoristaService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/ajudas-motorista")
@Tag(name = "AjudaMotorista")
public class AjudaMotoristaController {

    private final AjudaMotoristaService service;

    public AjudaMotoristaController(AjudaMotoristaService service) {
        this.service = service;
    }

    @Get
    public Pagina<AjudaMotoristaResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public AjudaMotoristaResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public AjudaMotoristaResponseDTO criar(Authentication auth, @Body AjudaMotoristaRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public AjudaMotoristaResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body AjudaMotoristaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public AjudaMotoristaResponseDTO editar(Authentication auth, @PathVariable Long id, @Body AjudaMotoristaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
