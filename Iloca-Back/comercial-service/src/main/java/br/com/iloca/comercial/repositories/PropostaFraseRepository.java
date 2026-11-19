package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.propostafrase.PropostaFrase;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PropostaFraseRepository extends TenantRepository<PropostaFrase, Long> {}
