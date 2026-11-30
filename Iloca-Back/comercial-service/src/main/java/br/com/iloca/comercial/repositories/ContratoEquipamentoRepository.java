package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamento;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

import java.util.List;

@Repository
public interface ContratoEquipamentoRepository extends TenantRepository<ContratoEquipamento, Long> {

    List<ContratoEquipamento> findByEmpresaIdAndContratoIdOrderById(Long empresaId, Long contratoId);

    void deleteByEmpresaIdAndContratoId(Long empresaId, Long contratoId);
}
