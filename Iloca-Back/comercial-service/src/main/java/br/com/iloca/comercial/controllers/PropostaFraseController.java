package br.com.iloca.comercial.controllers;

import br.com.iloca.comercial.common.propostafrase.PropostaFraseRequestDTO;
import br.com.iloca.comercial.common.propostafrase.PropostaFraseResponseDTO;
import br.com.iloca.comercial.services.PropostaFraseService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/proposta-frases")
@Tag(name = "PropostaFrase")
public class PropostaFraseController {

    private final PropostaFraseService service;

    public PropostaFraseController(PropostaFraseService service) {
        this.service = service;
    }

    @Get
    public Pagina<PropostaFraseResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public PropostaFraseResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public PropostaFraseResponseDTO criar(Authentication auth, @Body PropostaFraseRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public PropostaFraseResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body PropostaFraseRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public PropostaFraseResponseDTO editar(Authentication auth, @PathVariable Long id, @Body PropostaFraseRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
