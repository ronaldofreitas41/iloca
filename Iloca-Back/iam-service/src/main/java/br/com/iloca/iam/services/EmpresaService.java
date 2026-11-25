package br.com.iloca.iam.services;

import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.iam.common.empresa.Empresa;
import br.com.iloca.iam.common.empresa.EmpresaRequestDTO;
import br.com.iloca.iam.common.empresa.EmpresaResponseDTO;
import br.com.iloca.iam.common.usuario.Usuario;
import br.com.iloca.iam.auth.Senhas;
import br.com.iloca.iam.kafka.event.EmpresaEventDTO;
import br.com.iloca.iam.kafka.producer.EmpresaProducer;
import br.com.iloca.iam.repositories.EmpresaRepository;
import br.com.iloca.iam.repositories.UsuarioRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Perfis;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import io.micronaut.http.HttpStatus;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Instant;
import java.util.List;

/** Gestão de empresas: exclusiva do SUPER_ADMIN. */
@Singleton
public class EmpresaService {

    private static final Logger LOG = LoggerFactory.getLogger(EmpresaService.class);

    private final EmpresaRepository empresas;
    private final UsuarioRepository usuarios;
    private final UsuarioService usuarioService;
    private final EmpresaProducer producer;
    private final Auditor auditor;
    private final EmpresaPurgeService purge;

    public EmpresaService(EmpresaRepository empresas, UsuarioRepository usuarios, UsuarioService usuarioService,
                          EmpresaProducer producer, Auditor auditor, EmpresaPurgeService purge) {
        this.purge = purge;
        this.empresas = empresas;
        this.usuarios = usuarios;
        this.usuarioService = usuarioService;
        this.producer = producer;
        this.auditor = auditor;
    }

    private static void exigirSuperAdmin(Sessao s) {
        if (!s.superAdmin()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Somente o SUPER_ADMIN pode gerenciar empresas.");
        }
    }

    @Transactional
    public List<EmpresaResponseDTO> listar(Sessao s) {
        exigirSuperAdmin(s);
        return empresas.findAllOrderByIdDesc().stream().map(this::responder).toList();
    }

    @Transactional
    public EmpresaResponseDTO buscar(Sessao s, Long id) {
        exigirSuperAdmin(s);
        return responder(carregar(id));
    }

    /** Perfil da empresa do próprio usuário (nome, logo, cores): qualquer usuário autenticado da empresa. */
    @Transactional
    public EmpresaResponseDTO atual(Sessao s) {
        return responder(carregar(s.tenant()));
    }

    @Transactional
    public EmpresaResponseDTO criar(Sessao s, EmpresaRequestDTO r) {
        exigirSuperAdmin(s);
        if (r.nome() == null || r.nome().isBlank()) throw ApiException.invalido("Informe o nome da empresa.");
        if (r.maxUsuarios() == null || r.maxUsuarios() < 1) {
            throw ApiException.invalido("Informe a quantidade de usuários da empresa (mínimo 1, já contando o administrador).");
        }
        Empresa e = new Empresa();
        aplicar(e, r);
        validarCnpj(e.getCnpj(), null);
        Empresa salva = empresas.save(e);
        publicar("EMPRESA_CRIADA", salva);
        auditor.registrar(s, "CRIAR", "empresas", salva.getId(), salva.getNome());
        return responder(salva);
    }

    @Transactional
    public EmpresaResponseDTO atualizar(Sessao s, Long id, EmpresaRequestDTO r) {
        exigirSuperAdmin(s);
        Empresa e = carregar(id);
        boolean estavaAtiva = e.getAtivo();
        if (r.maxUsuarios() != null) {
            long atuais = usuarios.countByEmpresaId(id);
            if (r.maxUsuarios() < 1 || r.maxUsuarios() < atuais) {
                throw ApiException.conflito("A empresa já tem " + atuais + " usuário(s): o limite não pode ser menor que isso.");
            }
        }
        aplicar(e, r);
        validarCnpj(e.getCnpj(), id);
        Empresa salva = empresas.update(e);
        publicar(estavaAtiva != salva.getAtivo() ? (salva.getAtivo() ? "EMPRESA_ATIVADA" : "EMPRESA_INATIVADA") : "EMPRESA_ATUALIZADA", salva);
        auditor.registrar(s, "EDITAR", "empresas", id, salva.getNome());
        return responder(salva);
    }

    /**
     * Sem `cascata`, só exclui empresa sem usuários. Com `cascata` (confirmado pelo SUPER_ADMIN), apaga a empresa
     * e todos os dados vinculados a ela em todos os serviços. Irreversível.
     */
    public void excluir(Sessao s, Long id, boolean cascata) {
        exigirSuperAdmin(s);
        Empresa e = carregar(id);
        if (!cascata) {
            if (usuarios.countByEmpresaId(id) > 0) {
                throw ApiException.conflito("A empresa possui usuários. Inative-a em vez de excluir.");
            }
            empresas.deleteById(id);
        } else {
            purge.apagarEmpresaECascata(id);
        }
        publicar("EMPRESA_EXCLUIDA", e);
        auditor.registrar(s, "EXCLUIR", "empresas", id, e.getNome() + (cascata ? " (com todos os dados)" : ""));
    }

    /** Usuários criados na empresa (visão do SUPER_ADMIN). */
    @Transactional
    public List<br.com.iloca.iam.common.usuario.UsuarioResponseDTO> listarUsuarios(Sessao s, Long id) {
        exigirSuperAdmin(s);
        carregar(id);
        return usuarios.findByEmpresaIdOrderByIdDesc(id).stream().map(usuarioService::responder).toList();
    }

    /** Apaga todos os usuários da empresa (inclusive o ADMIN). */
    public int excluirUsuarios(Sessao s, Long id) {
        exigirSuperAdmin(s);
        Empresa e = carregar(id);
        int apagados = purge.apagarUsuarios(id);
        auditor.registrar(s, "EXCLUIR_USUARIOS", "empresas", id, apagados + " usuário(s) da empresa " + e.getNome());
        return apagados;
    }

    /** O SUPER_ADMIN cria o primeiro ADMIN da empresa; ADMINs seguintes não são criados por esta rota. */
    @Transactional
    public br.com.iloca.iam.common.usuario.UsuarioResponseDTO criarPrimeiroAdmin(Sessao s, Long empresaId,
            br.com.iloca.iam.common.usuario.UsuarioRequestDTO r) {
        exigirSuperAdmin(s);
        Empresa empresa = carregar(empresaId);
        UsuarioService.exigirVaga(empresa, usuarios.countByEmpresaId(empresaId));
        if (usuarios.countByEmpresaIdAndPerfil(empresaId, Perfis.ADMIN) > 0) {
            throw ApiException.conflito("Esta empresa já possui um ADMIN.");
        }
        if (r.nome() == null || r.nome().isBlank() || r.login() == null || r.login().isBlank()) {
            throw ApiException.invalido("Informe nome, login e senha do administrador.");
        }
        Senhas.validarForca(r.senha());
        if (usuarios.existsByLogin(r.login().trim())) throw ApiException.conflito("Este login já está em uso.");
        Usuario u = new Usuario();
        u.setEmpresaId(empresaId);
        u.setNome(r.nome().trim());
        u.setLogin(r.login().trim());
        u.setSenha(Senhas.hash(r.senha()));
        u.setPerfil(Perfis.ADMIN);
        Usuario salvo = usuarios.save(u);
        auditor.registrar(s, "CRIAR_ADMIN", "usuarios", salvo.getId(), "ADMIN " + salvo.getLogin() + " da empresa " + empresaId);
        return usuarioService.responder(salvo);
    }

    private Empresa carregar(Long id) {
        return empresas.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Empresa não encontrada."));
    }

    private void validarCnpj(String cnpj, Long id) {
        if (cnpj == null || cnpj.isBlank()) return;
        boolean duplicado = id == null ? empresas.existsByCnpj(cnpj) : empresas.existsByCnpjAndIdNotEqual(cnpj, id);
        if (duplicado) throw ApiException.conflito("Já existe uma empresa com este CNPJ.");
    }

    private void publicar(String tipo, Empresa e) {
        try {
            producer.enviar(String.valueOf(e.getId()), new EmpresaEventDTO(tipo, e.getId(), e.getNome(), Boolean.TRUE.equals(e.getAtivo()), Instant.now()));
        } catch (RuntimeException ex) {
            LOG.warn("Falha ao publicar evento {}: {}", tipo, ex.getMessage());
        }
    }

    private static final java.util.Set<String> TIPOS_VENCIMENTO = java.util.Set.of("pagamento", "teste_gratis");

    private static void aplicar(Empresa e, EmpresaRequestDTO r) {
        if (r.nome() != null) e.setNome(r.nome().trim());
        if (r.razaoSocial() != null) e.setRazaoSocial(r.razaoSocial());
        if (r.cpf() != null) e.setCpf(Mascaras.cpf(r.cpf()));
        if (r.cnpj() != null) e.setCnpj(r.cnpj().isBlank() ? null : Mascaras.cnpj(r.cnpj()));
        if (r.inscricaoEstadual() != null) e.setInscricaoEstadual(r.inscricaoEstadual());
        if (r.telefone() != null) e.setTelefone(Mascaras.telefone(r.telefone()));
        if (r.email() != null) e.setEmail(r.email());
        if (r.endereco() != null) e.setEndereco(r.endereco());
        if (r.cidade() != null) e.setCidade(r.cidade());
        if (r.estado() != null) e.setEstado(r.estado());
        if (r.cep() != null) e.setCep(r.cep());
        if (r.ativo() != null) e.setAtivo(r.ativo());
        if (r.logo() != null) e.setLogo(r.logo());
        if (r.corPrimaria() != null) e.setCorPrimaria(r.corPrimaria());
        if (r.corSecundaria() != null) e.setCorSecundaria(r.corSecundaria());
        if (r.maxUsuarios() != null) e.setMaxUsuarios(r.maxUsuarios());
        // texto vazio limpa o vencimento; ausente (null) mantém o que está gravado
        if (r.dataVencimento() != null) {
            e.setDataVencimento(r.dataVencimento().isBlank() ? null : Conv.data(r.dataVencimento(), "data_vencimento"));
        }
        if (r.tipoVencimento() != null) {
            String tipo = r.tipoVencimento().trim().toLowerCase();
            if (!tipo.isEmpty() && !TIPOS_VENCIMENTO.contains(tipo)) {
                throw ApiException.invalido("Tipo de vencimento inválido. Use \"pagamento\" ou \"teste_gratis\".");
            }
            e.setTipoVencimento(tipo.isEmpty() ? null : tipo);
        }
        if (e.getDataVencimento() != null && e.getTipoVencimento() == null) e.setTipoVencimento("pagamento");
    }

    EmpresaResponseDTO responder(Empresa e) {
        return new EmpresaResponseDTO(e.getId(), e.getNome(), e.getRazaoSocial(), e.getCpf(), e.getCnpj(),
                e.getInscricaoEstadual(), e.getTelefone(), e.getEmail(), e.getEndereco(), e.getCidade(), e.getEstado(),
                e.getCep(), e.getAtivo(), e.getLogo(), e.getCorPrimaria(), e.getCorSecundaria(), e.getCriadoEm(), e.getAtualizadoEm(),
                e.getMaxUsuarios(), usuarios.countByEmpresaId(e.getId()),
                e.getDataVencimento(), e.getTipoVencimento());
    }
}
