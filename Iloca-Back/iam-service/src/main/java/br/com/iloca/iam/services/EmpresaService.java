package br.com.iloca.iam.services;

import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.iam.common.empresa.Empresa;
import br.com.iloca.iam.common.empresa.EmpresaRequestDTO;
import br.com.iloca.iam.common.empresa.EmpresaResponseDTO;
import br.com.iloca.iam.common.empresa.PlanoRequestDTO;
import br.com.iloca.iam.common.empresa.PlanosCatalogoDTO;
import br.com.iloca.iam.common.usuario.Usuario;
import br.com.iloca.iam.auth.Senhas;
import br.com.iloca.iam.kafka.event.EmpresaEventDTO;
import br.com.iloca.iam.kafka.producer.EmpresaProducer;
import br.com.iloca.iam.repositories.EmpresaRepository;
import br.com.iloca.iam.repositories.UsuarioRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Perfis;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import io.micronaut.http.HttpStatus;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Clientes do sistema: geridos pelo SUPER_ADMIN.
 * Empresas do grupo (principal e secundárias): geridas por cada cliente, com a permissão "empresas".
 */
@Singleton
public class EmpresaService {

    private static final Logger LOG = LoggerFactory.getLogger(EmpresaService.class);

    private final EmpresaRepository empresas;
    private final UsuarioRepository usuarios;
    private final UsuarioService usuarioService;
    private final EmpresaProducer producer;
    private final Auditor auditor;
    private final EmpresaPurgeService purge;
    private final PlanoService planos;

    public EmpresaService(EmpresaRepository empresas, UsuarioRepository usuarios, UsuarioService usuarioService,
                          EmpresaProducer producer, Auditor auditor, EmpresaPurgeService purge, PlanoService planos) {
        this.planos = planos;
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
        return empresas.findByGrupoIdIsNullOrderByIdDesc().stream().map(this::responder).toList();
    }

    @Transactional
    public PlanosCatalogoDTO planos(Sessao s) {
        exigirSuperAdmin(s);
        return planos.catalogo();
    }

    @Transactional
    public PlanosCatalogoDTO.Plano criarPlano(Sessao s, PlanoRequestDTO r) {
        exigirSuperAdmin(s);
        PlanosCatalogoDTO.Plano p = planos.criar(r);
        auditor.registrar(s, "CRIAR", "planos", p.id(), p.nome() + ": " + String.join(", ", p.funcoes()));
        return p;
    }

    @Transactional
    public PlanosCatalogoDTO.Plano atualizarPlano(Sessao s, String plano, PlanoRequestDTO r) {
        exigirSuperAdmin(s);
        PlanosCatalogoDTO.Plano p = planos.atualizar(plano, r);
        auditor.registrar(s, "EDITAR", "planos", p.id(), p.nome() + ": " + String.join(", ", p.funcoes()));
        return p;
    }

    @Transactional
    public void excluirPlano(Sessao s, String plano) {
        exigirSuperAdmin(s);
        auditor.registrar(s, "EXCLUIR", "planos", plano, planos.excluir(plano));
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
        // sem plano a empresa teria acesso a tudo: na criação ele é obrigatório
        if (r.plano() == null || r.plano().isBlank()) throw ApiException.invalido("Escolha o plano da empresa.");
        Empresa e = new Empresa();
        aplicar(e, r);
        planos.aplicar(e, r);
        coresPadrao(e);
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
        String planoAnterior = planos.descrever(e);
        planos.aplicar(e, r);
        String planoNovo = planos.descrever(e);
        validarCnpj(e.getCnpj(), id);
        Empresa salva = empresas.update(e);
        publicar(estavaAtiva != salva.getAtivo() ? (salva.getAtivo() ? "EMPRESA_ATIVADA" : "EMPRESA_INATIVADA") : "EMPRESA_ATUALIZADA", salva);
        auditor.registrar(s, "EDITAR", "empresas", id, salva.getNome());
        if (!planoAnterior.equals(planoNovo)) {
            auditor.registrar(s, "ALTERAR_PLANO", "empresas", id, salva.getNome() + ": " + planoAnterior + " -> " + planoNovo);
        }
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

    // ---------- empresas do grupo (do próprio cliente) ----------

    private static final String RECURSO_GRUPO = "empresas";
    /** Logo e cores do PDF mudam na tela Configurações, com a permissão dela. */
    private static final String RECURSO_CONFIGURACOES = "configuracoes";
    /** Cores da iloca: toda empresa nasce com elas (e volta a elas ao restaurar o padrão). */
    static final String COR_PRIMARIA_PADRAO = "#c43d0b";
    static final String COR_SECUNDARIA_PADRAO = "#0f1b2d";
    static final String COR_TEXTO_RODAPE_PADRAO = "#ffffff";
    private static final java.util.regex.Pattern COR_HEX = java.util.regex.Pattern.compile("^#[0-9a-fA-F]{6}$");

    /** A principal (o próprio cliente) seguida das secundárias dele. */
    @Transactional
    public List<EmpresaResponseDTO> listarGrupo(Sessao s) {
        s.exigir(RECURSO_GRUPO, Acao.VER);
        return emitentes(s);
    }

    /** Opções de empresa emitente nas telas de proposta, frota, medição e relatórios: qualquer usuário do cliente. */
    @Transactional
    public List<EmpresaResponseDTO> emitentes(Sessao s) {
        Long tenant = s.tenant();
        List<EmpresaResponseDTO> grupo = new ArrayList<>();
        grupo.add(responder(carregar(tenant)));
        empresas.findByGrupoIdOrderById(tenant).forEach(e -> grupo.add(responder(e)));
        return grupo;
    }

    @Transactional
    public EmpresaResponseDTO criarDoGrupo(Sessao s, EmpresaRequestDTO r) {
        Long tenant = s.exigir(RECURSO_GRUPO, Acao.EDITAR);
        if (r.nome() == null || r.nome().isBlank()) throw ApiException.invalido("Informe o nome da empresa.");
        Empresa e = new Empresa();
        e.setGrupoId(tenant);
        aplicarCadastro(e, r);
        coresPadrao(e);
        if (r.ativo() != null) e.setAtivo(r.ativo());
        validarCnpjNoGrupo(tenant, e.getCnpj(), null);
        Empresa salva = empresas.save(e);
        auditor.registrar(s, "CRIAR", RECURSO_GRUPO, salva.getId(), salva.getNome());
        return responder(salva);
    }

    /** Na principal só os dados cadastrais mudam: situação, limite de usuários e vencimento são do SUPER_ADMIN. */
    @Transactional
    public EmpresaResponseDTO atualizarDoGrupo(Sessao s, Long id, EmpresaRequestDTO r) {
        Long tenant = s.exigir(RECURSO_GRUPO, Acao.EDITAR);
        Empresa e = carregarDoGrupo(tenant, id);
        if (r.nome() != null && r.nome().isBlank()) throw ApiException.invalido("Informe o nome da empresa.");
        boolean principal = e.getGrupoId() == null;
        aplicarCadastro(e, r);
        if (!principal && r.ativo() != null) e.setAtivo(r.ativo());
        if (principal) validarCnpj(e.getCnpj(), tenant);
        else validarCnpjNoGrupo(tenant, e.getCnpj(), id);
        Empresa salva = empresas.update(e);
        if (principal) publicar("EMPRESA_ATUALIZADA", salva);
        auditor.registrar(s, "EDITAR", RECURSO_GRUPO, id, salva.getNome());
        return responder(salva);
    }

    /**
     * Configurações: logo e cores que saem nos PDFs de uma empresa do grupo. Cor vazia volta à da iloca;
     * logo vazio tira o logo próprio (o PDF usa o da iloca).
     */
    @Transactional
    public EmpresaResponseDTO atualizarIdentidade(Sessao s, Long id, EmpresaRequestDTO r) {
        Long tenant = s.exigir(RECURSO_CONFIGURACOES, Acao.EDITAR);
        Empresa e = carregarDoGrupo(tenant, id);
        if (r.logo() != null) e.setLogo(r.logo().isBlank() ? null : r.logo());
        if (r.corPrimaria() != null) e.setCorPrimaria(cor(r.corPrimaria(), COR_PRIMARIA_PADRAO, "primária"));
        if (r.corSecundaria() != null) e.setCorSecundaria(cor(r.corSecundaria(), COR_SECUNDARIA_PADRAO, "secundária"));
        if (r.corTextoRodape() != null) e.setCorTextoRodape(cor(r.corTextoRodape(), COR_TEXTO_RODAPE_PADRAO, "do texto do rodapé"));
        Empresa salva = empresas.update(e);
        if (e.getGrupoId() == null) publicar("EMPRESA_ATUALIZADA", salva);
        auditor.registrar(s, "EDITAR", RECURSO_CONFIGURACOES, id, "Logo e cores do PDF - " + salva.getNome());
        return responder(salva);
    }

    private static String cor(String valor, String padrao, String qual) {
        String v = valor.trim();
        if (v.isEmpty()) return padrao;
        if (!COR_HEX.matcher(v).matches()) throw ApiException.invalido("Cor " + qual + " inválida: use o formato #RRGGBB.");
        return v.toLowerCase(java.util.Locale.ROOT);
    }

    /** Empresa nova começa com as cores da iloca. */
    private static void coresPadrao(Empresa e) {
        if (e.getCorPrimaria() == null || e.getCorPrimaria().isBlank()) e.setCorPrimaria(COR_PRIMARIA_PADRAO);
        if (e.getCorSecundaria() == null || e.getCorSecundaria().isBlank()) e.setCorSecundaria(COR_SECUNDARIA_PADRAO);
        if (e.getCorTextoRodape() == null || e.getCorTextoRodape().isBlank()) e.setCorTextoRodape(COR_TEXTO_RODAPE_PADRAO);
    }

    @Transactional
    public void excluirDoGrupo(Sessao s, Long id) {
        Long tenant = s.exigir(RECURSO_GRUPO, Acao.EXCLUIR);
        Empresa e = carregarDoGrupo(tenant, id);
        if (e.getGrupoId() == null) throw ApiException.conflito("A empresa principal não pode ser excluída.");
        empresas.deleteById(id);
        auditor.registrar(s, "EXCLUIR", RECURSO_GRUPO, id, e.getNome());
    }

    private Empresa carregarDoGrupo(Long tenant, Long id) {
        return empresas.findById(id)
                .filter(e -> tenant.equals(e.getId()) || tenant.equals(e.getGrupoId()))
                .orElseThrow(() -> ApiException.naoEncontrado("Empresa não encontrada."));
    }

    private void validarCnpjNoGrupo(Long tenant, String cnpj, Long id) {
        if (cnpj == null || cnpj.isBlank()) return;
        boolean duplicado = emUso(carregar(tenant), cnpj, id)
                || empresas.findByGrupoIdOrderById(tenant).stream().anyMatch(e -> emUso(e, cnpj, id));
        if (duplicado) throw ApiException.conflito("Já existe uma empresa do grupo com este CNPJ.");
    }

    private static boolean emUso(Empresa e, String cnpj, Long ignorar) {
        return cnpj.equals(e.getCnpj()) && !e.getId().equals(ignorar);
    }

    /** Cliente do sistema (nunca uma empresa secundária). */
    private Empresa carregar(Long id) {
        return empresas.findById(id).filter(e -> e.getGrupoId() == null)
                .orElseThrow(() -> ApiException.naoEncontrado("Empresa não encontrada."));
    }

    private void validarCnpj(String cnpj, Long id) {
        if (cnpj == null || cnpj.isBlank()) return;
        boolean duplicado = id == null ? empresas.existsByCnpjAndGrupoIdIsNull(cnpj) : empresas.existsByCnpjAndGrupoIdIsNullAndIdNotEqual(cnpj, id);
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

    /** Dados cadastrais (o que aparece nos documentos). Logo e cores ficam em Configurações (atualizarIdentidade). */
    private static void aplicarCadastro(Empresa e, EmpresaRequestDTO r) {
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
    }

    /** Tudo que o SUPER_ADMIN pode alterar em um cliente. */
    private static void aplicar(Empresa e, EmpresaRequestDTO r) {
        aplicarCadastro(e, r);
        // o SUPER_ADMIN ainda pode definir logo e cores ao cadastrar/editar o cliente
        if (r.logo() != null) e.setLogo(r.logo());
        if (r.corPrimaria() != null) e.setCorPrimaria(r.corPrimaria());
        if (r.corSecundaria() != null) e.setCorSecundaria(r.corSecundaria());
        if (r.ativo() != null) e.setAtivo(r.ativo());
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
                e.getDataVencimento(), e.getTipoVencimento(), e.getGrupoId() == null ? "principal" : "secundaria",
                e.getCorTextoRodape(),
                e.getPlano(), planos.liberadas(e), e.getPlanoFuncoes() != null);
    }
}
