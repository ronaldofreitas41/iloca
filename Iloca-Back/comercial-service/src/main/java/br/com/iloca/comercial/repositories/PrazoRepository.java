package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.prazo.Prazo;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PrazoRepository extends TenantRepository<Prazo, Long> {}
