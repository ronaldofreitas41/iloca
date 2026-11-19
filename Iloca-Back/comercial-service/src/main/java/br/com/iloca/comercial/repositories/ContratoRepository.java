package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.contrato.Contrato;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ContratoRepository extends TenantRepository<Contrato, Long> {}
