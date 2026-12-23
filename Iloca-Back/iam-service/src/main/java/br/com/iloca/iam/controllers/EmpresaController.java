package br.com.iloca.iam.controllers;

import br.com.iloca.iam.common.empresa.EmpresaRequestDTO;
import br.com.iloca.iam.common.empresa.EmpresaResponseDTO;
import br.com.iloca.iam.common.empresa.PlanoRequestDTO;
import br.com.iloca.iam.common.empresa.PlanosCatalogoDTO;
import br.com.iloca.iam.common.usuario.UsuarioRequestDTO;
import br.com.iloca.iam.common.usuario.UsuarioResponseDTO;
import br.com.iloca.iam.services.EmpresaService;
import br.com.iloca.shared.crud.Mensagem;
import br.com.iloca.shared.crud.Pagina;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import io.micronaut.http.annotation.*;
import io.micronaut.security.authentication.Authentication;
import io.swagger.v3.oas.annotations.tags.Tag;

@Controller("/empresas")
@Tag(name = "Empresas")
public class EmpresaController {

    private final EmpresaService service;

    public EmpresaController(EmpresaService service) {
        this.service = service;
    }

    @Get
    public Pagina<EmpresaResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    /** Planos e funções para o SUPER_ADMIN configurar as empresas. */
    @Get("/planos")
    public PlanosCatalogoDTO planos(Authentication auth) {
        return service.planos(Sessao.de(auth));
    }

    @Post("/planos")
    @Status(HttpStatus.CREATED)
    public PlanosCatalogoDTO.Plano criarPlano(Authentication auth, @Body PlanoRequestDTO body) {
        return service.criarPlano(Sessao.de(auth), body);
    }

    @Put("/planos/{plano}")
    public PlanosCatalogoDTO.Plano atualizarPlano(Authentication auth, @PathVariable String plano, @Body PlanoRequestDTO body) {
        return service.atualizarPlano(Sessao.de(auth), plano, body);
    }

    @Delete("/planos/{plano}")
    public Mensagem excluirPlano(Authentication auth, @PathVariable String plano) {
        service.excluirPlano(Sessao.de(auth), plano);
        return new Mensagem("Plano excluído com sucesso.");
    }

    /** Dados da empresa do próprio usuário (logo, cores). */
    @Get("/atual")
    public EmpresaResponseDTO atual(Authentication auth) {
        return service.atual(Sessao.de(auth));
    }

    /** Empresas do grupo do usuário (principal e secundárias) para escolher como emitente. */
    @Get("/emitentes")
    public Pagina<EmpresaResponseDTO> emitentes(Authentication auth) {
        return new Pagina<>(service.emitentes(Sessao.de(auth)), 1);
    }

    @Get("/grupo")
    public Pagina<EmpresaResponseDTO> grupo(Authentication auth) {
        return new Pagina<>(service.listarGrupo(Sessao.de(auth)), 1);
    }

    @Post("/grupo")
    @Status(HttpStatus.CREATED)
    public EmpresaResponseDTO criarDoGrupo(Authentication auth, @Body EmpresaRequestDTO body) {
        return service.criarDoGrupo(Sessao.de(auth), body);
    }

    @Put("/grupo/{id}")
    public EmpresaResponseDTO atualizarDoGrupo(Authentication auth, @PathVariable Long id, @Body EmpresaRequestDTO body) {
        return service.atualizarDoGrupo(Sessao.de(auth), id, body);
    }

    /** Configurações: logo e cores do PDF (permissão "configuracoes"). */
    @Put("/grupo/{id}/identidade")
    public EmpresaResponseDTO atualizarIdentidade(Authentication auth, @PathVariable Long id, @Body EmpresaRequestDTO body) {
        return service.atualizarIdentidade(Sessao.de(auth), id, body);
    }

    @Delete("/grupo/{id}")
    public Mensagem excluirDoGrupo(Authentication auth, @PathVariable Long id) {
        service.excluirDoGrupo(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }

    @Get("/{id}")
    public EmpresaResponseDTO buscar(Authentication auth, @PathVariable Long id) {
        return service.buscar(Sessao.de(auth), id);
    }

    @Post
    @Status(HttpStatus.CREATED)
    public EmpresaResponseDTO criar(Authentication auth, @Body EmpresaRequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public EmpresaResponseDTO atualizar(Authentication auth, @PathVariable Long id, @Body EmpresaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public EmpresaResponseDTO editar(Authentication auth, @PathVariable Long id, @Body EmpresaRequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable Long id, @QueryValue(defaultValue = "false") boolean cascata) {
        service.excluir(Sessao.de(auth), id, cascata);
        return new Mensagem("Registro excluído com sucesso.");
    }

    /** SUPER_ADMIN lista os usuários da empresa. */
    @Get("/{id}/usuarios")
    public java.util.List<UsuarioResponseDTO> usuarios(Authentication auth, @PathVariable Long id) {
        return service.listarUsuarios(Sessao.de(auth), id);
    }

    /** SUPER_ADMIN apaga todos os usuários da empresa. */
    @Delete("/{id}/usuarios")
    public Mensagem excluirUsuarios(Authentication auth, @PathVariable Long id) {
        int n = service.excluirUsuarios(Sessao.de(auth), id);
        return new Mensagem(n + " usuário(s) excluído(s).");
    }

    /** SUPER_ADMIN cria o primeiro ADMIN da empresa. */
    @Post("/{id}/admin")
    @Status(HttpStatus.CREATED)
    public UsuarioResponseDTO criarAdmin(Authentication auth, @PathVariable Long id, @Body UsuarioRequestDTO body) {
        return service.criarPrimeiroAdmin(Sessao.de(auth), id, body);
    }
}
