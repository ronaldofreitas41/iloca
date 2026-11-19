package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.contabancaria.ContaBancaria;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ContaBancariaRepository extends TenantRepository<ContaBancaria, Long> {}
