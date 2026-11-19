package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.tabelapreco.TabelaPreco;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface TabelaPrecoRepository extends TenantRepository<TabelaPreco, Long> {}
