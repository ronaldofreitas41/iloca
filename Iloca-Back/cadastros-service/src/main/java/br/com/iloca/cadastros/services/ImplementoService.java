package br.com.iloca.cadastros.services;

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

    private final SequenciaService sequencias;
    private final EquipamentoRepository repoEquipamento;

    public ImplementoService(ImplementoRepository repository, Auditor auditor, SequenciaService sequencias, EquipamentoRepository repoEquipamento) {
        super(repository, auditor, "frota");
        this.sequencias = sequencias;
        this.repoEquipamento = repoEquipamento;
    }

    @Override
    protected Implemento nova() {
        return new Implemento();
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
        if (r.situacaoFinanceira() != null) entidade.setSituacaoFinanceira(r.situacaoFinanceira());
        if (r.modalidadeFinanciamento() != null) entidade.setModalidadeFinanciamento(r.modalidadeFinanciamento());
        if (r.bancoFinanciamento() != null) entidade.setBancoFinanciamento(r.bancoFinanciamento());
        if (r.tipoParcela() != null) entidade.setTipoParcela(r.tipoParcela());
        if (r.quantidadeParcelas() != null) entidade.setQuantidadeParcelas(Conv.inteiro(r.quantidadeParcelas(), "quantidade_parcelas"));
        if (r.financiamentoGerado() != null) entidade.setFinanciamentoGerado(Conv.bool(r.financiamentoGerado()));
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
                entidade.getCriadoEm());
    }

    @Override
    protected Long idDe(Implemento entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Implemento entidade) {
        return "Implemento " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(Implemento entidade, ImplementoRequestDTO r, Sessao sessao) {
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
        if (entidade.getEquipamentoId() != null) {
            repoEquipamento.findByIdAndEmpresaId(entidade.getEquipamentoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: equipamento_id."));
        }
    }
}
