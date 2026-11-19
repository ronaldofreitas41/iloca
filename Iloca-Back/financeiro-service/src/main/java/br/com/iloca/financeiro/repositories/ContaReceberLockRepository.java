package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.contareceber.ContaReceber;
import io.micronaut.data.annotation.Query;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.GenericRepository;

import java.util.Collection;
import java.util.Optional;

@Repository
public interface ContaReceberLockRepository extends GenericRepository<ContaReceber, String> {

    @Query(value = "SELECT * FROM contas_receber WHERE empresa_id = :empresaId AND id = :id FOR UPDATE", nativeQuery = true)
    Optional<ContaReceber> findByEmpresaIdAndIdForUpdate(Long empresaId, String id);

    long countByEmpresaIdAndMedicaoIdAndStatus(Long empresaId, Long medicaoId, String status);

    boolean existsByEmpresaIdAndMedicaoId(Long empresaId, Long medicaoId);

    void deleteByEmpresaIdAndMedicaoId(Long empresaId, Long medicaoId);

    long countByEmpresaIdAndPrejuizoIdAndStatusIn(Long empresaId, Long prejuizoId, Collection<String> status);
}
