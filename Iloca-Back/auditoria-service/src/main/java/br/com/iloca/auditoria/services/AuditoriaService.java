package br.com.iloca.auditoria.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.auditoria.common.auditoria.Auditoria;
import br.com.iloca.auditoria.common.auditoria.AuditoriaResponseDTO;
import br.com.iloca.auditoria.repositories.AuditoriaRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.AuditoriaEventDTO;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.http.HttpStatus;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

@Singleton
public class AuditoriaService {

    private final AuditoriaRepository repository;

    public AuditoriaService(AuditoriaRepository repository) {
        this.repository = repository;
    }

    /** Grava o evento vindo do Kafka. O empresa_id é o do evento (preenchido a partir do JWT no serviço de origem). */
    @Transactional
    public void registrar(AuditoriaEventDTO e) {
        Auditoria a = new Auditoria();
        a.setEmpresaId(e.empresaId());
        a.setUsuarioId(e.usuarioId());
        a.setUsuarioNome(e.usuarioNome());
        a.setAcao(e.acao());
        a.setModulo(e.modulo());
        a.setRegistroId(e.registroId());
        a.setDescricao(e.descricao());
        if (e.ocorridoEm() != null) a.setCriadoEm(LocalDateTime.ofInstant(e.ocorridoEm(), ZoneOffset.UTC));
        repository.save(a);
    }

    /** ADMIN vê a auditoria da própria empresa; SUPER_ADMIN vê tudo. Demais perfis não têm acesso. */
    @Transactional
    public List<AuditoriaResponseDTO> listar(Sessao s, String modulo, String acao) {
        if (!s.admin() && !s.superAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Somente administradores acessam a auditoria.");
        }
        if (!s.superAdmin()) s.exigirFuncao(FuncaoPlano.AUDITORIA);
        List<Auditoria> base = s.superAdmin() ? repository.findTop500OrderByIdDesc()
                : repository.findTop500ByEmpresaIdOrderByIdDesc(s.tenant());
        return base.stream()
                .filter(a -> modulo == null || modulo.equals(a.getModulo()))
                .filter(a -> acao == null || acao.equals(a.getAcao()))
                .map(a -> new AuditoriaResponseDTO(a.getId(), a.getEmpresaId(), a.getUsuarioId(), a.getUsuarioNome(),
                        a.getAcao(), a.getModulo(), a.getRegistroId(), a.getDescricao(), a.getCriadoEm()))
                .toList();
    }
}
