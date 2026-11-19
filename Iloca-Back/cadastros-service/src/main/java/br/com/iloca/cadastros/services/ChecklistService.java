package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.checklist.Checklist;
import br.com.iloca.cadastros.common.checklist.ChecklistRequestDTO;
import br.com.iloca.cadastros.common.checklist.ChecklistResponseDTO;
import br.com.iloca.cadastros.repositories.ChecklistRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Ids;

@Singleton
public class ChecklistService extends CrudService<Checklist, String, ChecklistRequestDTO, ChecklistResponseDTO> {


    public ChecklistService(ChecklistRepository repository, Auditor auditor) {
        super(repository, auditor, "checklist");

    }

    @Override
    protected Checklist nova() {
        return new Checklist();
    }

    @Override
    protected void aplicar(Checklist entidade, ChecklistRequestDTO r) {
        if (r.nome() != null) entidade.setNome(r.nome());
        if (r.categoria() != null) entidade.setCategoria(r.categoria());
        if (r.createdAt() != null) entidade.setCreatedAt(Conv.dataHora(r.createdAt(), "created_at"));
    }

    @Override
    protected ChecklistResponseDTO responder(Checklist entidade) {
        return new ChecklistResponseDTO(entidade.getId(),
                entidade.getNome(),
                entidade.getCategoria(),
                entidade.getCreatedAt());
    }

    @Override
    protected String idDe(Checklist entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Checklist entidade) {
        return "Checklist " + entidade.getId() + " - " + entidade.getNome();
    }

    @Override
    protected void antesDeCriar(Checklist entidade, ChecklistRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getNome() == null || entidade.getNome().isBlank()) throw ApiException.invalido("Informe o campo nome.");
        if (entidade.getCategoria() == null || entidade.getCategoria().isBlank()) throw ApiException.invalido("Informe o campo categoria.");

    }
}
