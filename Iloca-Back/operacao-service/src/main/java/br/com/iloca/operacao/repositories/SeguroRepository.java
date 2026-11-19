package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.seguro.Seguro;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface SeguroRepository extends TenantRepository<Seguro, Long> {}
