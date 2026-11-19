package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.despesa.Despesa;
import io.micronaut.data.annotation.Query;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.GenericRepository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DespesaLockRepository extends GenericRepository<Despesa, Long> {

    @Query(value = "SELECT * FROM despesas WHERE empresa_id = :empresaId AND id = :id FOR UPDATE", nativeQuery = true)
    Optional<Despesa> findByEmpresaIdAndIdForUpdate(Long empresaId, Long id);

    List<Despesa> findByEmpresaIdAndMedicaoId(Long empresaId, Long medicaoId);

    long countByEmpresaIdAndMedicaoIdAndStatusDisp(Long empresaId, Long medicaoId, String statusDisp);

    boolean existsByEmpresaIdAndMedicaoId(Long empresaId, Long medicaoId);

    void deleteByEmpresaIdAndMedicaoId(Long empresaId, Long medicaoId);
}
