package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.equipamento.Equipamento;
import br.com.iloca.cadastros.common.equipamento.EquipamentoRequestDTO;
import br.com.iloca.cadastros.common.equipamento.EquipamentoResponseDTO;
import br.com.iloca.cadastros.repositories.EquipamentoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class EquipamentoService extends CrudService<Equipamento, Long, EquipamentoRequestDTO, EquipamentoResponseDTO> {


    public EquipamentoService(EquipamentoRepository repository, Auditor auditor) {
        super(repository, auditor, "frota");

    }

    @Override
    protected Equipamento nova() {
        return new Equipamento();
    }

    @Override
    protected void aplicar(Equipamento entidade, EquipamentoRequestDTO r) {
        if (r.empresaEmitenteId() != null) entidade.setEmpresaEmitenteId(Conv.longo(r.empresaEmitenteId(), "empresa_emitente_id"));
        if (r.modalidadeFinanciamento() != null) entidade.setModalidadeFinanciamento(r.modalidadeFinanciamento());
        if (r.inmetroVenc() != null) entidade.setInmetroVenc(Conv.data(r.inmetroVenc(), "inmetro_venc"));
        if (r.outrosNome() != null) entidade.setOutrosNome(r.outrosNome());
        if (r.outrosVenc() != null) entidade.setOutrosVenc(Conv.data(r.outrosVenc(), "outros_venc"));
        if (r.financiamentoGerado() != null) entidade.setFinanciamentoGerado(Conv.bool(r.financiamentoGerado()));
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.serie() != null) entidade.setSerie(r.serie());
        if (r.frota() != null) entidade.setFrota(r.frota());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.marca() != null) entidade.setMarca(r.marca());
        if (r.modelo() != null) entidade.setModelo(r.modelo());
        if (r.ano() != null) entidade.setAno(r.ano());
        if (r.renavam() != null) entidade.setRenavam(r.renavam());
        if (r.chassi() != null) entidade.setChassi(r.chassi());
        if (r.kmAtual() != null) entidade.setKmAtual(Conv.decimal(r.kmAtual(), "km_atual"));
        if (r.horimetro() != null) entidade.setHorimetro(Conv.decimal(r.horimetro(), "horimetro"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
        if (r.crv() != null) entidade.setCrv(r.crv());
        if (r.estado() != null) entidade.setEstado(r.estado());
        if (r.dtKmAtual() != null) entidade.setDtKmAtual(Conv.dataHora(r.dtKmAtual(), "dt_km_atual"));
        if (r.prorietario() != null) entidade.setProrietario(r.prorietario());
        if (r.crlv() != null) entidade.setCrlv(r.crlv());
        if (r.valorAquisi_O() != null) entidade.setValorAquisi_O(Conv.decimal(r.valorAquisi_O(), "valor_aquisi__o"));
        if (r.dataAquisicao() != null) entidade.setDataAquisicao(Conv.dataHora(r.dataAquisicao(), "data_aquisicao"));
        if (r.situacaoFinanceira() != null) entidade.setSituacaoFinanceira(r.situacaoFinanceira());
        if (r.quantidadeParcelas() != null) entidade.setQuantidadeParcelas(r.quantidadeParcelas());
        if (r.tipoParcela() != null) entidade.setTipoParcela(r.tipoParcela());
        if (r.valorParcela() != null) entidade.setValorParcela(Conv.decimal(r.valorParcela(), "valor_parcela"));
        if (r.parcelasPagas() != null) entidade.setParcelasPagas(r.parcelasPagas());
        if (r.dataPrimeiraParcela() != null) entidade.setDataPrimeiraParcela(Conv.dataHora(r.dataPrimeiraParcela(), "data_primeira_parcela"));
        if (r.bancoFinanciamento() != null) entidade.setBancoFinanciamento(r.bancoFinanciamento());
        if (r.dataLevantamento() != null) entidade.setDataLevantamento(Conv.dataHora(r.dataLevantamento(), "data_levantamento"));
        if (r.valorQuitacaoAtual() != null) entidade.setValorQuitacaoAtual(Conv.decimal(r.valorQuitacaoAtual(), "valor_quitacao_atual"));
        if (r.valorAtualizado() != null) entidade.setValorAtualizado(Conv.decimal(r.valorAtualizado(), "valor_atualizado"));
        if (r.desvalorizacaoAnual() != null) entidade.setDesvalorizacaoAnual(r.desvalorizacaoAnual());
        if (r.possuiImplemento() != null) entidade.setPossuiImplemento(Conv.inteiro(r.possuiImplemento(), "possui_implemento"));
        if (r.tipoImplemento() != null) entidade.setTipoImplemento(r.tipoImplemento());
        if (r.marcaImplemento() != null) entidade.setMarcaImplemento(r.marcaImplemento());
        if (r.modeloImplemento() != null) entidade.setModeloImplemento(r.modeloImplemento());
        if (r.valorImplemento() != null) entidade.setValorImplemento(Conv.decimal(r.valorImplemento(), "valor_implemento"));
        if (r.dataCompraImplemento() != null) entidade.setDataCompraImplemento(Conv.dataHora(r.dataCompraImplemento(), "data_compra_implemento"));
        if (r.obsImplemento() != null) entidade.setObsImplemento(r.obsImplemento());
        if (r.vencimentoLicencaAntt() != null) entidade.setVencimentoLicencaAntt(Conv.dataHora(r.vencimentoLicencaAntt(), "vencimento_licenca_antt"));
        if (r.cronotacografoVenc() != null) entidade.setCronotacografoVenc(Conv.dataHora(r.cronotacografoVenc(), "cronotacografo_venc"));
        if (r.seguroId() != null) entidade.setSeguroId(r.seguroId());
    }

    @Override
    protected EquipamentoResponseDTO responder(Equipamento entidade) {
        return new EquipamentoResponseDTO(entidade.getId(),
                entidade.getEmpresaEmitenteId(),
                entidade.getModalidadeFinanciamento(),
                entidade.getInmetroVenc(),
                entidade.getOutrosNome(),
                entidade.getOutrosVenc(),
                entidade.getFinanciamentoGerado(),
                entidade.getPlaca(),
                entidade.getSerie(),
                entidade.getFrota(),
                entidade.getTipo(),
                entidade.getMarca(),
                entidade.getModelo(),
                entidade.getAno(),
                entidade.getRenavam(),
                entidade.getChassi(),
                entidade.getKmAtual(),
                entidade.getHorimetro(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                entidade.getCrv(),
                entidade.getEstado(),
                entidade.getDtKmAtual(),
                entidade.getProrietario(),
                entidade.getCrlv(),
                entidade.getValorAquisi_O(),
                entidade.getDataAquisicao(),
                entidade.getSituacaoFinanceira(),
                entidade.getQuantidadeParcelas(),
                entidade.getTipoParcela(),
                entidade.getValorParcela(),
                entidade.getParcelasPagas(),
                entidade.getDataPrimeiraParcela(),
                entidade.getBancoFinanciamento(),
                entidade.getDataLevantamento(),
                entidade.getValorQuitacaoAtual(),
                entidade.getValorAtualizado(),
                entidade.getDesvalorizacaoAnual(),
                entidade.getPossuiImplemento(),
                entidade.getTipoImplemento(),
                entidade.getMarcaImplemento(),
                entidade.getModeloImplemento(),
                entidade.getValorImplemento(),
                entidade.getDataCompraImplemento(),
                entidade.getObsImplemento(),
                entidade.getVencimentoLicencaAntt(),
                entidade.getCronotacografoVenc(),
                entidade.getSeguroId());
    }

    @Override
    protected Long idDe(Equipamento entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Equipamento entidade) {
        return "Equipamento " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(Equipamento entidade, EquipamentoRequestDTO r, Sessao sessao) {


    }
}
