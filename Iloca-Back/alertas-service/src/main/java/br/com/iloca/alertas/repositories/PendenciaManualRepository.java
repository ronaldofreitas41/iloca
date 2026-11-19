package br.com.iloca.alertas.repositories;

import br.com.iloca.alertas.common.pendenciamanual.PendenciaManual;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PendenciaManualRepository extends TenantRepository<PendenciaManual, Long> {}
