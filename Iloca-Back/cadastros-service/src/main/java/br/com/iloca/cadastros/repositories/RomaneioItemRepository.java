package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.romaneioitem.RomaneioItem;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface RomaneioItemRepository extends TenantRepository<RomaneioItem, Long> {}
