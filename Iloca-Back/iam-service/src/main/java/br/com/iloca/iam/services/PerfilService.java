package br.com.iloca.iam.services;

import br.com.iloca.iam.auth.PermissoesCatalogo;
import br.com.iloca.iam.common.perfil.Perfil;
import br.com.iloca.iam.common.perfil.PerfilRequestDTO;
import br.com.iloca.iam.common.perfil.PerfilResponseDTO;
import br.com.iloca.iam.repositories.PerfilRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Perfis;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Json;
import jakarta.inject.Singleton;

import java.util.List;

/** Modelos de permissão da empresa. Só o ADMIN passa na checagem do recurso "perfis" (nenhum catálogo o concede). */
@Singleton
public class PerfilService extends CrudService<Perfil, Long, PerfilRequestDTO, PerfilResponseDTO> {

    private final Json json;

    public PerfilService(PerfilRepository repository, Auditor auditor, Json json) {
        super(repository, auditor, "perfis");
        this.json = json;
    }

    @Override
    protected Perfil nova() {
        return new Perfil();
    }

    @Override
    protected void aplicar(Perfil p, PerfilRequestDTO r) {
        if (r.nome() != null) p.setNome(r.nome().trim());
        if (r.descricao() != null) p.setDescricao(r.descricao());
        if (r.permissoes() != null) p.setPermissoes(json.paraTexto(PermissoesCatalogo.validar(r.permissoes())));
    }

    @Override
    @SuppressWarnings("unchecked")
    protected PerfilResponseDTO responder(Perfil p) {
        Object o = json.paraObjeto(p.getPermissoes());
        return new PerfilResponseDTO(p.getId(), p.getNome(), p.getDescricao(), o instanceof List<?> l ? (List<String>) l : List.of());
    }

    @Override
    protected Long idDe(Perfil p) {
        return p.getId();
    }

    @Override
    protected void antesDeCriar(Perfil p, PerfilRequestDTO r, Sessao s) {
        validarNome(p);
    }

    @Override
    protected void antesDeAtualizar(Perfil p, PerfilRequestDTO r, Sessao s) {
        validarNome(p);
    }

    private void validarNome(Perfil p) {
        if (p.getNome() == null || p.getNome().isBlank()) throw ApiException.invalido("Informe o nome do perfil.");
        if (Perfis.ADMIN.equalsIgnoreCase(p.getNome()) || Perfis.SUPER_ADMIN.equalsIgnoreCase(p.getNome())) {
            throw ApiException.invalido("Nome de perfil reservado.");
        }
    }
}
