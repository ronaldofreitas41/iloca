package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.checklistitem.ChecklistItem;
import br.com.iloca.cadastros.common.checklistitem.ChecklistItemRequestDTO;
import br.com.iloca.cadastros.common.checklistitem.ChecklistItemResponseDTO;
import br.com.iloca.cadastros.repositories.ChecklistItemRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Ids;
import br.com.iloca.cadastros.repositories.ChecklistRepository;

@Singleton
public class ChecklistItemService extends CrudService<ChecklistItem, String, ChecklistItemRequestDTO, ChecklistItemResponseDTO> {

    private final ChecklistRepository repoChecklist;

    public ChecklistItemService(ChecklistItemRepository repository, Auditor auditor, ChecklistRepository repoChecklist) {
        super(repository, auditor, "checklist");
        this.repoChecklist = repoChecklist;
    }

    @Override
    protected ChecklistItem nova() {
        return new ChecklistItem();
    }

    @Override
    protected void aplicar(ChecklistItem entidade, ChecklistItemRequestDTO r) {
        if (r.checklistId() != null) entidade.setChecklistId(r.checklistId());
        if (r.texto() != null) entidade.setTexto(r.texto());
        if (r.createdAt() != null) entidade.setCreatedAt(Conv.dataHora(r.createdAt(), "created_at"));
    }

    @Override
    protected ChecklistItemResponseDTO responder(ChecklistItem entidade) {
        return new ChecklistItemResponseDTO(entidade.getId(),
                entidade.getChecklistId(),
                entidade.getTexto(),
                entidade.getCreatedAt());
    }

    @Override
    protected String idDe(ChecklistItem entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(ChecklistItem entidade, ChecklistItemRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getChecklistId() == null || entidade.getChecklistId().isBlank()) throw ApiException.invalido("Informe o campo checklist_id.");
        if (entidade.getTexto() == null || entidade.getTexto().isBlank()) throw ApiException.invalido("Informe o campo texto.");
        if (entidade.getChecklistId() != null) {
            repoChecklist.findByIdAndEmpresaId(entidade.getChecklistId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: checklist_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(ChecklistItem entidade, ChecklistItemRequestDTO r, Sessao sessao) {
        if (entidade.getChecklistId() != null) {
            repoChecklist.findByIdAndEmpresaId(entidade.getChecklistId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: checklist_id."));
        }
    }
}
