package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.tratativa.Tratativa;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface TratativaRepository extends TenantRepository<Tratativa, Long> {}
