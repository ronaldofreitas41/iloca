package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.checklistitem.ChecklistItem;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ChecklistItemRepository extends TenantRepository<ChecklistItem, String> {}
