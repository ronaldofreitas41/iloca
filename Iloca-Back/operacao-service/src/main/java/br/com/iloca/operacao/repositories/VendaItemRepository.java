package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.vendaitem.VendaItem;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface VendaItemRepository extends TenantRepository<VendaItem, String> {}
