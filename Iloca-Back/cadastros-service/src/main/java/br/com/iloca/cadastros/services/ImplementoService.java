package br.com.iloca.cadastros.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.shared.security.Acao;
import io.micronaut.transaction.annotation.Transactional;
import java.util.List;
import br.com.iloca.cadastros.kafka.FinanciamentoGeradoEventDTO;
import br.com.iloca.cadastros.kafka.FinanciamentoProducer;
import br.com.iloca.cadastros.common.implemento.Implemento;
import br.com.iloca.cadastros.common.implemento.ImplementoRequestDTO;
import br.com.iloca.cadastros.common.implemento.ImplementoResponseDTO;
import br.com.iloca.cadastros.repositories.ImplementoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.cadastros.repositories.EquipamentoRepository;

@Singleton
public class ImplementoService extends CrudService<Implemento, Long, ImplementoRequestDTO, ImplementoResponseDTO> {

    private final ImplementoRepository repository;
    private final FinanciamentoProducer producer;
    private final SequenciaService sequencias;
    private final EquipamentoRepository repoEquipamento;

    public ImplementoService(ImplementoRepository repository, Auditor auditor, SequenciaService sequencias, EquipamentoRepository repoEquipamento, FinanciamentoProducer producer) {
        super(repository, auditor, "frota");
        this.sequencias = sequencias;
        this.repository = repository;
        this.producer = producer;
        this.repoEquipamento = repoEquipamento;
    }

    /** Implementos usam a permissão da frota, mas são contratados à parte. */
    @Override
    protected void exigirExtra(Sessao sessao, Acao acao) {
        sessao.exigirFuncao(FuncaoPlano.IMPLEMENTOS);
    }

    @Override
    protected Implemento nova() {
        return new Implemento();
    }

    /** Salva e, no financiamento, pede ao financeiro o lançamento das parcelas no Contas a Pagar. */
    @Override
    @Transactional
    public ImplementoResponseDTO criar(Sessao s, ImplementoRequestDTO r) {
        var parcelas = Parcelas.ler(r.situacaoFinanceira(), r.modalidadeFinanciamento(), r.tipoParcela(), r.parcelas(), true, Parcelas.MODALIDADES_IMPLEMENTO);
        ImplementoResponseDTO salvo = super.criar(s, r);
        if (parcelas.isEmpty()) return salvo;
        gerarParcelas(s, salvo.id(), parcelas);
        return buscar(s, salvo.id());
    }

    @Override
    @Transactional
    public ImplementoResponseDTO atualizar(Sessao s, Long id, ImplementoRequestDTO r) {
        var parcelas = Parcelas.ler(r.situacaoFinanceira(), r.modalidadeFinanciamento(), r.tipoParcela(), r.parcelas(), false, Parcelas.MODALIDADES_IMPLEMENTO);
        ImplementoResponseDTO salvo = super.atualizar(s, id, r);
        if (parcelas.isEmpty()) return salvo;
        gerarParcelas(s, id, parcelas);
        return buscar(s, id);
    }

    /** Uma única vez por item: depois de lançadas, as parcelas são ajustadas no Contas a Pagar. */
    private void gerarParcelas(Sessao s, Long id, List<FinanciamentoGeradoEventDTO.Parcela> parcelas) {
        Implemento e = carregar(s.exigir("frota", Acao.EDITAR), id);
        if (Boolean.TRUE.equals(e.getFinanciamentoGerado())) return;
        e.setFinanciamentoGerado(true);
        repository.update(e);
        producer.gerado(String.valueOf(e.getEmpresaId()), new FinanciamentoGeradoEventDTO(e.getEmpresaId(), "implemento:" + id,
                "Financiamento " + e.getModalidadeFinanciamento() + " — " + "implemento " + e.getNumero(), e.getBancoFinanciamento(), e.getPlaca(), parcelas));
    }

    @Override
    protected void aplicar(Implemento entidade, ImplementoRequestDTO r) {
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.marca() != null) entidade.setMarca(r.marca());
        if (r.modelo() != null) entidade.setModelo(r.modelo());
        if (r.ano() != null) entidade.setAno(r.ano());
        if (r.niev() != null) entidade.setNiev(r.niev());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.valorAquisicao() != null) entidade.setValorAquisicao(Conv.decimal(r.valorAquisicao(), "valor_aquisicao"));
        if (r.dataAquisicao() != null) entidade.setDataAquisicao(Conv.data(r.dataAquisicao(), "data_aquisicao"));
        if (r.valorEntrada() != null) entidade.setValorEntrada(Conv.decimal(r.valorEntrada(), "valor_entrada"));
        if (r.situacaoFinanceira() != null) entidade.setSituacaoFinanceira(r.situacaoFinanceira());
        if (r.modalidadeFinanciamento() != null) entidade.setModalidadeFinanciamento(r.modalidadeFinanciamento());
        if (r.bancoFinanciamento() != null) entidade.setBancoFinanciamento(r.bancoFinanciamento());
        if (r.tipoParcela() != null) entidade.setTipoParcela(r.tipoParcela());
        if (r.quantidadeParcelas() != null) entidade.setQuantidadeParcelas(Conv.inteiro(r.quantidadeParcelas(), "quantidade_parcelas"));
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
    }

    @Override
    protected ImplementoResponseDTO responder(Implemento entidade) {
        return new ImplementoResponseDTO(entidade.getId(),
                entidade.getNumero(),
                entidade.getEquipamentoId(),
                entidade.getPlaca(),
                entidade.getMarca(),
                entidade.getModelo(),
                entidade.getAno(),
                entidade.getNiev(),
                entidade.getDescricao(),
                entidade.getValorAquisicao(),
                entidade.getDataAquisicao(),
                entidade.getSituacaoFinanceira(),
                entidade.getModalidadeFinanciamento(),
                entidade.getBancoFinanciamento(),
                entidade.getTipoParcela(),
                entidade.getQuantidadeParcelas(),
                entidade.getFinanciamentoGerado(),
                entidade.getCriadoEm(),
                entidade.getValorEntrada());
    }

    @Override
    protected Long idDe(Implemento entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Implemento entidade) {
        return "Implemento " + entidade.getId() + " - " + entidade.getNumero();
    }

    /** "Incluso na placa": financiado junto com o caminhão, então precisa estar ligado a um veículo. */
    private static void exigirVeiculoSeIncluso(Implemento e) {
        if ("Incluso na placa".equals(e.getSituacaoFinanceira()) && e.getEquipamentoId() == null) {
            throw ApiException.invalido("Selecione o veículo em que o implemento está incluso.");
        }
    }

    @Override
    protected void antesDeCriar(Implemento entidade, ImplementoRequestDTO r, Sessao sessao) {
        exigirVeiculoSeIncluso(entidade);
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "IMP"));
        }
        if (entidade.getEquipamentoId() != null) {
            repoEquipamento.findByIdAndEmpresaId(entidade.getEquipamentoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: equipamento_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(Implemento entidade, ImplementoRequestDTO r, Sessao sessao) {
        // só quando a tela mexe no financeiro: desvincular o implemento na venda do veículo não passa por aqui
        if (r.situacaoFinanceira() != null) exigirVeiculoSeIncluso(entidade);
        if (entidade.getEquipamentoId() != null) {
            repoEquipamento.findByIdAndEmpresaId(entidade.getEquipamentoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: equipamento_id."));
        }
    }
}
