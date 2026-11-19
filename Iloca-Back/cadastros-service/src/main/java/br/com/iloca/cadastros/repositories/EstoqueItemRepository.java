package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.estoqueitem.EstoqueItem;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface EstoqueItemRepository extends TenantRepository<EstoqueItem, Long> {}
