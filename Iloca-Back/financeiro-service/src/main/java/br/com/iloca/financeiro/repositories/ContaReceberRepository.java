package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ContaReceberRepository extends TenantRepository<ContaReceber, String> {}
