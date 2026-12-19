package br.com.iloca.financeiro.services;

import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotorista;
import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotoristaRequestDTO;
import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotoristaResponseDTO;
import br.com.iloca.financeiro.repositories.AjudaMotoristaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;

import java.util.List;

/**
 * Ajudas de custo de motoristas e de corretores. Cada tipo tem a sua permissão ("ajudas_motoristas" e
 * "corretores"): quem só pode ver motoristas não recebe os corretores, e vice-versa. Valor, telefone e dados de
 * pagamento do corretor só saem do servidor para quem tem "corretores:valores"; sem ela, a edição também não os altera.
 */
@Singleton
public class AjudaMotoristaService extends CrudService<AjudaMotorista, Long, AjudaMotoristaRequestDTO, AjudaMotoristaResponseDTO> {

    public static final String MOTORISTAS = "ajudas_motoristas";
    public static final String CORRETORES = "corretores";
    public static final String MOTORISTA = "motorista";
    public static final String CORRETOR = "corretor";

    private final AjudaMotoristaRepository repository;
    private final Auditor auditor;
    private final SequenciaService sequencias;

    public AjudaMotoristaService(AjudaMotoristaRepository repository, Auditor auditor, SequenciaService sequencias) {
        super(repository, auditor, MOTORISTAS);
        this.repository = repository;
        this.auditor = auditor;
        this.sequencias = sequencias;
    }

    public static boolean corretor(AjudaMotorista a) {
        return CORRETOR.equals(a.getTipo());
    }

    /** Módulo de permissão do tipo da ajuda. */
    public static String recursoDo(AjudaMotorista a) {
        return corretor(a) ? CORRETORES : MOTORISTAS;
    }

    /** Pode ver valor, telefone e dados de pagamento desta ajuda? (motorista: sempre que pode ver a ajuda). */
    public static boolean valoresVisiveis(Sessao s, AjudaMotorista a) {
        return !corretor(a) || s.podeAcao(AcoesPermissao.CORRETORES_VALORES);
    }

    /** Pode ver a ajuda (lista, painel)? */
    public static boolean podeVer(Sessao s, AjudaMotorista a) {
        return s.pode(recursoDo(a), Acao.VER);
    }

    private static String tipoInformado(String tipo) {
        if (tipo == null || tipo.isBlank()) return null;
        String t = tipo.trim().toLowerCase();
        if (!MOTORISTA.equals(t) && !CORRETOR.equals(t)) throw ApiException.invalido("Tipo da ajuda inválido: use motorista ou corretor.");
        return t;
    }

    @Override
    @Transactional
    public List<AjudaMotoristaResponseDTO> listar(Sessao s) {
        boolean motoristas = s.pode(MOTORISTAS, Acao.VER);
        boolean corretores = s.pode(CORRETORES, Acao.VER);
        if (!motoristas && !corretores) s.exigir(MOTORISTAS, Acao.VER); // recusa com a mensagem padrão
        return repository.findByEmpresaIdOrderByIdDesc(s.tenant()).stream()
                .filter(a -> corretor(a) ? corretores : motoristas)
                .map(a -> responder(a, s))
                .toList();
    }

    @Override
    @Transactional
    public AjudaMotoristaResponseDTO buscar(Sessao s, Long id) {
        AjudaMotorista a = carregar(s.tenant(), id);
        s.exigir(recursoDo(a), Acao.VER);
        return responder(a, s);
    }

    @Override
    @Transactional
    public AjudaMotoristaResponseDTO criar(Sessao s, AjudaMotoristaRequestDTO r) {
        String tipo = tipoInformado(r.tipo());
        AjudaMotorista a = nova();
        a.setTipo(tipo == null ? MOTORISTA : tipo);
        Long tenant = s.exigir(recursoDo(a), Acao.CRIAR);
        a.setEmpresaId(tenant);
        aplicar(a, r, true); // quem lança o corretor informa o valor, mesmo sem poder vê-lo depois
        antesDeCriar(a, r, s);
        AjudaMotorista salva = repository.save(a);
        auditor.registrar(s, "CRIAR", recursoDo(salva), salva.getId(), resumo(salva));
        return responder(salva, s);
    }

    @Override
    @Transactional
    public AjudaMotoristaResponseDTO atualizar(Sessao s, Long id, AjudaMotoristaRequestDTO r) {
        AjudaMotorista a = carregar(s.tenant(), id);
        s.exigir(recursoDo(a), Acao.EDITAR);
        boolean comValores = valoresVisiveis(s, a);
        String novoTipo = tipoInformado(r.tipo());
        if (novoTipo != null && !novoTipo.equals(a.getTipo())) {
            a.setTipo(novoTipo);
            s.exigir(recursoDo(a), Acao.EDITAR);
        }
        // campos que o usuário não vê chegam vazios da tela: não podem apagar o que está gravado
        aplicar(a, r, comValores);
        AjudaMotorista salva = repository.update(a);
        auditor.registrar(s, "EDITAR", recursoDo(salva), salva.getId(), resumo(salva));
        return responder(salva, s);
    }

    @Override
    @Transactional
    public void excluir(Sessao s, Long id) {
        Long tenant = s.tenant();
        AjudaMotorista a = carregar(tenant, id);
        s.exigir(recursoDo(a), Acao.EXCLUIR);
        String resumo = resumo(a);
        repository.deleteByIdAndEmpresaId(id, tenant);
        auditor.registrar(s, "EXCLUIR", recursoDo(a), id, resumo);
    }

    @Override
    protected AjudaMotorista nova() {
        return new AjudaMotorista();
    }

    @Override
    protected void aplicar(AjudaMotorista entidade, AjudaMotoristaRequestDTO r) {
        aplicar(entidade, r, true);
    }

    private void aplicar(AjudaMotorista entidade, AjudaMotoristaRequestDTO r, boolean comValores) {
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (comValores) {
            if (r.pix() != null) entidade.setPix(r.pix());
            if (r.agencia() != null) entidade.setAgencia(r.agencia());
            if (r.conta() != null) entidade.setConta(r.conta());
            if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
            if (r.telefone() != null) entidade.setTelefone(Mascaras.telefone(r.telefone()));
        }
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.confirmaUser() != null) entidade.setConfirmaUser(r.confirmaUser());
        if (r.empresa() != null) entidade.setEmpresa(r.empresa());
        if (r.motorista() != null) entidade.setMotorista(r.motorista());
        if (r.data() != null) entidade.setData(Conv.dataHora(r.data(), "data"));
        if (r.formaPagamento() != null) entidade.setFormaPagamento(r.formaPagamento());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.despesaId() != null) entidade.setDespesaId(Conv.longo(r.despesaId(), "despesa_id"));
        if (r.mesesTratados() != null) entidade.setMesesTratados(r.mesesTratados());
        if (r.recorrente() != null) entidade.setRecorrente(Conv.inteiro(r.recorrente(), "recorrente"));
        if (r.ativo() != null) entidade.setAtivo(r.ativo());
    }

    /** Resposta completa (uso interno, sem sessão). As rotas usam {@link #responder(AjudaMotorista, Sessao)}. */
    @Override
    protected AjudaMotoristaResponseDTO responder(AjudaMotorista entidade) {
        return montar(entidade, true);
    }

    private AjudaMotoristaResponseDTO responder(AjudaMotorista entidade, Sessao s) {
        return montar(entidade, valoresVisiveis(s, entidade));
    }

    private static AjudaMotoristaResponseDTO montar(AjudaMotorista e, boolean v) {
        return new AjudaMotoristaResponseDTO(e.getId(),
                e.getNumero(),
                v ? e.getPix() : null,
                v ? e.getAgencia() : null,
                v ? e.getConta() : null,
                v ? e.getValor() : null,
                e.getObservacoes(),
                e.getCriadoEm(),
                e.getConfirmaUser(),
                e.getEmpresa(),
                e.getMotorista(),
                v ? e.getTelefone() : null,
                e.getData(),
                e.getFormaPagamento(),
                e.getPlaca(),
                e.getDespesaId(),
                e.getMesesTratados(),
                e.getRecorrente(),
                e.getTipo() == null ? MOTORISTA : e.getTipo(),
                v,
                !Boolean.FALSE.equals(e.getAtivo()));
    }

    @Override
    protected Long idDe(AjudaMotorista entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(AjudaMotorista entidade) {
        return (corretor(entidade) ? "Corretor " : "AjudaMotorista ") + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(AjudaMotorista entidade, AjudaMotoristaRequestDTO r, Sessao sessao) {
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "AJU"));
        }
    }
}
