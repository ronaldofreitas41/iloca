package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.romaneio.Romaneio;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface RomaneioRepository extends TenantRepository<Romaneio, Long> {}
