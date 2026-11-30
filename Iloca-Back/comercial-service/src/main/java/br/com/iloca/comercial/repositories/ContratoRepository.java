package br.com.iloca.comercial.repositories;

import br.com.iloca.comercial.common.contrato.Contrato;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

import java.util.List;

@Repository
public interface ContratoRepository extends TenantRepository<Contrato, Long> {

    List<Contrato> findByEmpresaIdAndPropostaId(Long empresaId, String propostaId);

    List<Contrato> findByEmpresaIdAndDescricao(Long empresaId, String descricao);
}
