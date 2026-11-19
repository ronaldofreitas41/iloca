package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.proposta.Proposta;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PropostaRepository extends TenantRepository<Proposta, String> {}
