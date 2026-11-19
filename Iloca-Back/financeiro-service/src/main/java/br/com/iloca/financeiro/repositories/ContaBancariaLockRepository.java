package br.com.iloca.financeiro.repositories;

import br.com.iloca.financeiro.common.contabancaria.ContaBancaria;
import io.micronaut.data.annotation.Query;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.GenericRepository;

import java.util.Optional;

/** Leitura com SELECT ... FOR UPDATE: duas baixas simultâneas na mesma conta não corrompem o saldo. */
@Repository
public interface ContaBancariaLockRepository extends GenericRepository<ContaBancaria, Long> {

    @Query(value = "SELECT * FROM contas_bancarias WHERE empresa_id = :empresaId AND id = :id FOR UPDATE", nativeQuery = true)
    Optional<ContaBancaria> findByEmpresaIdAndIdForUpdate(Long empresaId, Long id);
}
