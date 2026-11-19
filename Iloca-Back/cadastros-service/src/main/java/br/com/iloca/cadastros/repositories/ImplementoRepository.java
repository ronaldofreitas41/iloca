package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.implemento.Implemento;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ImplementoRepository extends TenantRepository<Implemento, Long> {}
