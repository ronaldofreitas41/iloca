package br.com.iloca.iam.repositories;

import br.com.iloca.iam.common.usuario.Usuario;
import io.micronaut.data.annotation.Repository;
import io.micronaut.data.repository.CrudRepository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UsuarioRepository extends CrudRepository<Usuario, Long> {

    Optional<Usuario> findByLogin(String login);

    boolean existsByLogin(String login);

    boolean existsByPerfil(String perfil);

    long countByEmpresaIdAndPerfil(Long empresaId, String perfil);

    long countByEmpresaId(Long empresaId);

    List<Usuario> findByEmpresaIdOrderByIdDesc(Long empresaId);

    Optional<Usuario> findByIdAndEmpresaId(Long id, Long empresaId);
}
