package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.revisao.Revisao;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

import java.util.List;

@Repository
public interface RevisaoRepository extends TenantRepository<Revisao, Long> {

    List<Revisao> findByEmpresaIdAndEquipamentoIdOrderByIdDesc(Long empresaId, Long equipamentoId);
}
