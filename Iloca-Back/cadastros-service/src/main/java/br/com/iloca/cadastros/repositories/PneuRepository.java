package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.pneu.Pneu;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PneuRepository extends TenantRepository<Pneu, String> {}
