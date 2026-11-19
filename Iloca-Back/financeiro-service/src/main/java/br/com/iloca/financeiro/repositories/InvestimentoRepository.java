package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.investimento.Investimento;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface InvestimentoRepository extends TenantRepository<Investimento, Long> {}
