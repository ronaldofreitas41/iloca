package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.parceiro.Parceiro;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ParceiroRepository extends TenantRepository<Parceiro, Long> {}
