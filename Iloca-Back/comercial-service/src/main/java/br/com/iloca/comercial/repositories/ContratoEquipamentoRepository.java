package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamento;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface ContratoEquipamentoRepository extends TenantRepository<ContratoEquipamento, Long> {}
