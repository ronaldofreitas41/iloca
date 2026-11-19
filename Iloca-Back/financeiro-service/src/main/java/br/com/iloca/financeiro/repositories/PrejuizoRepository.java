package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.prejuizo.Prejuizo;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PrejuizoRepository extends TenantRepository<Prejuizo, Long> {}
