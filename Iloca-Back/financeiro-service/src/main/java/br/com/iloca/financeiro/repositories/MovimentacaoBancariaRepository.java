package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.movimentacaobancaria.MovimentacaoBancaria;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface MovimentacaoBancariaRepository extends TenantRepository<MovimentacaoBancaria, Long> {}
