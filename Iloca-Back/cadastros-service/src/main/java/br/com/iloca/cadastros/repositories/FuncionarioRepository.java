package br.com.iloca.cadastros.repositories;

import br.com.iloca.cadastros.common.funcionario.Funcionario;
import br.com.iloca.shared.tenant.TenantRepository;
import io.micronaut.data.annotation.Repository;

@Repository
public interface FuncionarioRepository extends TenantRepository<Funcionario, Long> {}
