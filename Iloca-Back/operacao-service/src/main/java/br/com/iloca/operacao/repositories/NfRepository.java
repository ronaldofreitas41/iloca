package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.nf.Nf;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface NfRepository extends TenantRepository<Nf, String> {}
