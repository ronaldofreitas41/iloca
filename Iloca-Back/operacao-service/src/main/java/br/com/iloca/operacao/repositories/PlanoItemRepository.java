package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.plano.PlanoItem;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PlanoItemRepository extends TenantRepository<PlanoItem, Long> {}
