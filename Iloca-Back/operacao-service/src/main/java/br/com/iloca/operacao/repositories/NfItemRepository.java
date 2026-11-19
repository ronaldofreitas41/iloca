package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.nfitem.NfItem;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface NfItemRepository extends TenantRepository<NfItem, String> {}
