package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotorista;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface AjudaMotoristaRepository extends TenantRepository<AjudaMotorista, Long> {}
