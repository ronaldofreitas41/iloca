package br.com.iloca.operacao.controllers;

import br.com.iloca.operacao.common.nf.NfRequestDTO;
import br.com.iloca.operacao.common.nf.NfResponseDTO;
import br.com.iloca.operacao.services.NfService;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;
import br.com.iloca.shared.crud.Mensagem;
import io.micronaut.http.HttpStatus;

@Controller("/nfs")
@Tag(name = "Nf")
public class NfController {

    private final NfService service;

    public NfController(NfService service) {
        this.service = service;
    }

    @Get
    public Pagina<NfResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public NfResponseDTO buscar(Authentication auth, @PathVariable String id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public NfResponseDTO criar(Authentication auth, @Body NfRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public NfResponseDTO atualizar(Authentication auth, @PathVariable String id, @Body NfRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public NfResponseDTO editar(Authentication auth, @PathVariable String id, @Body NfRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable String id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
}
