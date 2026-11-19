package br.com.iloca.operacao.repositories;

import br.com.iloca.operacao.common.medicao.Medicao;
import io.micronaut.data.annotation.Query;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.GenericRepository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MedicaoLockRepository extends GenericRepository<Medicao, Long> {

    /** SELECT ... FOR UPDATE: aprovações simultâneas da mesma medição não geram lançamento em duplicidade. */
    @Query(value = "SELECT * FROM medicoes WHERE empresa_id = :empresaId AND id = :id FOR UPDATE", nativeQuery = true)
    Optional<Medicao> findByEmpresaIdAndIdForUpdate(Long empresaId, Long id);

    List<Medicao> findByEmpresaIdAndMedicaoPrincipalIdAndPapelAndStatus(Long empresaId, Long medicaoPrincipalId, String papel, String status);
}
