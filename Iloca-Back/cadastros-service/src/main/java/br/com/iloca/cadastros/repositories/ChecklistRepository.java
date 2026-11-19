package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.checklist.Checklist;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ChecklistRepository extends TenantRepository<Checklist, String> {}
