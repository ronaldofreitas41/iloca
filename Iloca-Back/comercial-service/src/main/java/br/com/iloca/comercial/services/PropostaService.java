package br.com.iloca.comercial.services;

import br.com.iloca.comercial.common.proposta.Proposta;
import br.com.iloca.comercial.common.proposta.PropostaRequestDTO;
import br.com.iloca.comercial.common.proposta.PropostaResponseDTO;
import br.com.iloca.comercial.repositories.PropostaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.security.Acao;
import io.micronaut.transaction.annotation.Transactional;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.util.Ids;

@Singleton
public class PropostaService extends CrudService<Proposta, String, PropostaRequestDTO, PropostaResponseDTO> {

    private final Json json;

    private final ContratoService contratos;

    public PropostaService(PropostaRepository repository, Auditor auditor, Json json, ContratoService contratos) {
        super(repository, auditor, "propostas");
        this.json = json;
        this.contratos = contratos;
    }

    @Override
    @Transactional
    public PropostaResponseDTO criar(Sessao sessao, PropostaRequestDTO r) {
        PropostaResponseDTO criada = super.criar(sessao, r);
        if (Boolean.TRUE.equals(criada.aprovada())) contratos.gerarDaProposta(carregar(sessao.tenant(), criada.id()), sessao);
        return criada;
    }

    /**
     * O contrato nasce no momento em que a proposta passa a aprovada. Daí em diante a proposta fica travada:
     * só volta a ser editável quando o contrato a devolve (ação "devolver" no contrato).
     */
    @Override
    @Transactional
    public PropostaResponseDTO atualizar(Sessao sessao, String id, PropostaRequestDTO r) {
        Proposta atual = carregar(sessao.exigir(recurso(), Acao.EDITAR), id);
        boolean jaAprovada = Boolean.TRUE.equals(atual.getAprovada());
        travarSeTemContrato(atual, "alterada");
        PropostaResponseDTO salva = super.atualizar(sessao, id, r);
        if (!jaAprovada && Boolean.TRUE.equals(salva.aprovada())) contratos.gerarDaProposta(carregar(sessao.tenant(), id), sessao);
        return salva;
    }

    @Override
    protected Proposta nova() {
        return new Proposta();
    }

    @Override
    protected void aplicar(Proposta entidade, PropostaRequestDTO r) {
        if (r.empresaEmitenteId() != null) entidade.setEmpresaEmitenteId(r.empresaEmitenteId());
        if (r.data() != null) entidade.setData(Conv.data(r.data(), "data"));
        if (r.validade() != null) entidade.setValidade(Conv.data(r.validade(), "validade"));
        if (r.contratante() != null) entidade.setContratante(r.contratante());
        if (r.obra() != null) entidade.setObra(r.obra());
        if (r.veiculo() != null) entidade.setVeiculo(r.veiculo());
        if (r.modelo() != null) entidade.setModelo(r.modelo());
        if (r.ano() != null) entidade.setAno(r.ano());
        if (r.qtd() != null) entidade.setQtd(Conv.inteiro(r.qtd(), "qtd"));
        if (r.cobrancaModo() != null) entidade.setCobrancaModo(r.cobrancaModo());
        if (r.turnoFechado() != null) entidade.setTurnoFechado(Conv.inteiro(r.turnoFechado(), "turnoFechado"));
        if (r.valorFechado() != null) entidade.setValorFechado(Conv.decimal(r.valorFechado(), "valorFechado"));
        if (r.km() != null) entidade.setKm(r.km());
        if (r.horimetro() != null) entidade.setHorimetro(r.horimetro());
        if (r.mostrarKmHr() != null) entidade.setMostrarKmHr(Conv.bool(r.mostrarKmHr()));
        if (r.linhas() != null) entidade.setLinhas(json.paraTexto(r.linhas()));
        if (r.franquia() != null) entidade.setFranquia(r.franquia());
        if (r.obs() != null) entidade.setObs(r.obs());
        if (r.mobilTipo() != null) entidade.setMobilTipo(r.mobilTipo());
        if (r.mobilValor() != null) entidade.setMobilValor(Conv.decimal(r.mobilValor(), "mobilValor"));
        if (r.placa() != null) entidade.setPlaca(r.placa().isBlank() ? null : r.placa().trim().toUpperCase().substring(0, Math.min(r.placa().trim().length(), 12)));
        if (r.desmobilValor() != null) entidade.setDesmobilValor(Conv.decimal(r.desmobilValor(), "desmobilValor"));
        // texto vazio apaga a observação
        if (r.mobilObs() != null) entidade.setMobilObs(r.mobilObs().isBlank() ? null : r.mobilObs().trim());
        if (r.duracao() != null) entidade.setDuracao(r.duracao());
        if (r.tempoLocacao() != null) entidade.setTempoLocacao(Conv.inteiro(r.tempoLocacao(), "tempoLocacao"));
        if (r.multaTipo() != null) entidade.setMultaTipo(r.multaTipo());
        if (r.fidelidade() != null) entidade.setFidelidade(Conv.inteiro(r.fidelidade(), "fidelidade"));
        if (r.multaPct() != null) entidade.setMultaPct(Conv.decimal(r.multaPct(), "multaPct"));
        if (r.resp() != null) entidade.setResp(r.resp());
        if (r.seguro() != null) entidade.setSeguro(r.seguro());
        if (r.ciclo() != null) entidade.setCiclo(r.ciclo());
        if (r.pagamento() != null) entidade.setPagamento(r.pagamento());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criadoEm"));
        if (r.criadoPor() != null) entidade.setCriadoPor(r.criadoPor());
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.email() != null) entidade.setEmail(r.email());
        if (r.fotos() != null) entidade.setFotos(json.paraTexto(r.fotos()));
        if (r.aprovada() != null) entidade.setAprovada(Conv.bool(r.aprovada()));
        if (r.ctAssinado() != null) entidade.setCtAssinado(Conv.bool(r.ctAssinado()));
        if (r.equipsExtra() != null) entidade.setEquipsExtra(json.paraTexto(r.equipsExtra()));
        if (r.temSeguro() != null) entidade.setTemSeguro(r.temSeguro());
        if (r.manutTipo() != null) entidade.setManutTipo(r.manutTipo());
        if (r.incluirTurnos() != null) entidade.setIncluirTurnos(Conv.bool(r.incluirTurnos()));
        if (r.emitente() != null) entidade.setEmitente(r.emitente());
        if (r.frasesExcluidas() != null) entidade.setFrasesExcluidas(json.paraTexto(r.frasesExcluidas()));
        if (r.frasesPersonalizadas() != null) entidade.setFrasesPersonalizadas(json.paraTexto(r.frasesPersonalizadas()));
        if (r.clausula() != null) entidade.setClausula(r.clausula());
        if (r.emitenteCnpj() != null) entidade.setEmitenteCnpj(r.emitenteCnpj());
        if (r.emitenteCidade() != null) entidade.setEmitenteCidade(r.emitenteCidade());
    }

    @Override
    protected PropostaResponseDTO responder(Proposta entidade) {
        return new PropostaResponseDTO(entidade.getId(),
                entidade.getEmpresaEmitenteId(),
                entidade.getData(),
                entidade.getValidade(),
                entidade.getContratante(),
                entidade.getObra(),
                entidade.getVeiculo(),
                entidade.getModelo(),
                entidade.getAno(),
                entidade.getQtd(),
                entidade.getCobrancaModo(),
                entidade.getTurnoFechado(),
                entidade.getValorFechado(),
                entidade.getKm(),
                entidade.getHorimetro(),
                entidade.getMostrarKmHr(),
                json.paraObjeto(entidade.getLinhas()),
                entidade.getFranquia(),
                entidade.getObs(),
                entidade.getMobilTipo(),
                entidade.getMobilValor(),
                entidade.getDuracao(),
                entidade.getTempoLocacao(),
                entidade.getMultaTipo(),
                entidade.getFidelidade(),
                entidade.getMultaPct(),
                entidade.getResp(),
                entidade.getSeguro(),
                entidade.getCiclo(),
                entidade.getPagamento(),
                entidade.getCriadoEm(),
                entidade.getCriadoPor(),
                entidade.getNumero(),
                entidade.getEmail(),
                json.paraObjeto(entidade.getFotos()),
                entidade.getAprovada(),
                entidade.getCtAssinado(),
                json.paraObjeto(entidade.getEquipsExtra()),
                entidade.getTemSeguro(),
                entidade.getManutTipo(),
                entidade.getIncluirTurnos(),
                entidade.getEmitente(),
                json.paraObjeto(entidade.getFrasesExcluidas()),
                json.paraObjeto(entidade.getFrasesPersonalizadas()),
                entidade.getClausula(),
                entidade.getEmitenteCnpj(),
                entidade.getEmitenteCidade(),
                entidade.getDesmobilValor(),
                entidade.getPlaca(),
                entidade.getMobilObs());
    }

    @Override
    protected String idDe(Proposta entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Proposta entidade) {
        return "Proposta " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeExcluir(Proposta entidade, Sessao sessao) {
        travarSeTemContrato(entidade, "excluída");
    }

    /** Proposta aprovada que já virou contrato não muda mais (sem contrato, por exemplo excluído, ela fica livre). */
    private void travarSeTemContrato(Proposta p, String operacao) {
        if (Boolean.TRUE.equals(p.getAprovada()) && contratos.temContrato(p)) {
            throw ApiException.conflito("Proposta aprovada não pode ser " + operacao
                    + ". Para alterá-la, devolva o contrato para proposta (o contrato não pode estar aprovado).");
        }
    }

    @Override
    protected void antesDeCriar(Proposta entidade, PropostaRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());

    }
}
