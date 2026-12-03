package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.equipamento.Equipamento;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface EquipamentoRepository extends TenantRepository<Equipamento, Long> {

    java.util.List<Equipamento> findByEmpresaIdOrderById(Long empresaId);
}
