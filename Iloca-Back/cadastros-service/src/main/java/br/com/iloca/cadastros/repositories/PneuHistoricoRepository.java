package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.pneuhistorico.PneuHistorico;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface PneuHistoricoRepository extends TenantRepository<PneuHistorico, Long> {}
