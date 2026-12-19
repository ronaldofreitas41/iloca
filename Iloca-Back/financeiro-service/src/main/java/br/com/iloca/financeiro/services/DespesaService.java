package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.despesa.Despesa;
import br.com.iloca.financeiro.common.despesa.Rateio;
import br.com.iloca.financeiro.common.despesa.DespesaRequestDTO;
import br.com.iloca.financeiro.common.despesa.DespesaResponseDTO;
import br.com.iloca.financeiro.repositories.DespesaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;

@Singleton
public class DespesaService extends CrudService<Despesa, Long, DespesaRequestDTO, DespesaResponseDTO> {

    private final SequenciaService sequencias;
    private final RateioJson rateios;

    public DespesaService(DespesaRepository repository, Auditor auditor, SequenciaService sequencias, RateioJson rateios) {
        super(repository, auditor, "contas_pagar");
        this.sequencias = sequencias;
        this.rateios = rateios;
    }

    @Override
    protected Despesa nova() {
        return new Despesa();
    }

    @Override
    protected void aplicar(Despesa entidade, DespesaRequestDTO r) {
        if (r.medicaoId() != null) entidade.setMedicaoId(Conv.longo(r.medicaoId(), "medicao_id"));
        if (r.grupoParcela() != null) entidade.setGrupoParcela(r.grupoParcela());
        if (r.parcelaNum() != null) entidade.setParcelaNum(Conv.inteiro(r.parcelaNum(), "parcela_num"));
        if (r.parcelaTotal() != null) entidade.setParcelaTotal(Conv.inteiro(r.parcelaTotal(), "parcela_total"));
        if (r.origem() != null) entidade.setOrigem(r.origem());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.categoria() != null) entidade.setCategoria(r.categoria());
        if (r.fornecedor() != null) entidade.setFornecedor(r.fornecedor());
        if (r.dataCompetencia() != null) entidade.setDataCompetencia(Conv.data(r.dataCompetencia(), "data_competencia"));
        if (r.dataVencimento() != null) entidade.setDataVencimento(Conv.data(r.dataVencimento(), "data_vencimento"));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.antigo() != null) entidade.setAntigo(Conv.bool(r.antigo()));
        if (r.numDesp() != null) entidade.setNumDesp(r.numDesp());
        if (r.osId() != null) entidade.setOsId(r.osId());
        if (r.osItemId() != null) entidade.setOsItemId(r.osItemId());
        // lista vazia desfaz o rateio; ausente mantém, desde que o valor continue fechando com as placas
        if (r.rateio() != null) {
            entidade.setRateio(r.rateio().isEmpty() ? null : rateios.texto(Rateio.validar(r.rateio(), entidade.getValor())));
        } else if (r.valor() != null && entidade.getRateio() != null) {
            Rateio.validar(rateios.ler(entidade.getRateio()), entidade.getValor());
        }
        if (entidade.getRateio() != null) entidade.setPlaca(null);
    }

    @Override
    protected DespesaResponseDTO responder(Despesa entidade) {
        return new DespesaResponseDTO(entidade.getId(),
                entidade.getValorPago(),
                entidade.getMedicaoId(),
                entidade.getGrupoParcela(),
                entidade.getParcelaNum(),
                entidade.getParcelaTotal(),
                entidade.getOrigem(),
                entidade.getDescricao(),
                entidade.getCategoria(),
                entidade.getFornecedor(),
                entidade.getDataCompetencia(),
                entidade.getDataVencimento(),
                entidade.getDataPagamento(),
                entidade.getValor(),
                entidade.getStatusDisp(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                entidade.getContaBancoId(),
                entidade.getContaBanco(),
                entidade.getPlaca(),
                entidade.getAntigo(),
                entidade.getNumDesp(),
                entidade.getOsId(),
                entidade.getOsItemId(),
                rateios.ler(entidade.getRateio()));
    }

    @Override
    protected Long idDe(Despesa entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Despesa entidade) {
        return "Despesa " + entidade.getId() + " - " + entidade.getDescricao();
    }

    @Override
    protected void antesDeCriar(Despesa entidade, DespesaRequestDTO r, Sessao sessao) {
        if (entidade.getNumDesp() == null || entidade.getNumDesp().isBlank()) {
            entidade.setNumDesp(sequencias.proximo(entidade.getEmpresaId(), "DESP"));
        }

    }
}
