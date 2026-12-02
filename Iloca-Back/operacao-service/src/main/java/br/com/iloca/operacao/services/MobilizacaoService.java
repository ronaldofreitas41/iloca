package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.mobilizacao.Mobilizacao;
import br.com.iloca.operacao.common.mobilizacao.MobilizacaoRequestDTO;
import br.com.iloca.operacao.common.mobilizacao.MobilizacaoResponseDTO;
import br.com.iloca.operacao.repositories.MobilizacaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.sequence.SequenciaService;

@Singleton
public class MobilizacaoService extends CrudService<Mobilizacao, Long, MobilizacaoRequestDTO, MobilizacaoResponseDTO> {

    private final Json json;
    private final SequenciaService sequencias;
    private final VendaAvariaDesmobilizacao vendaAvaria;

    public MobilizacaoService(MobilizacaoRepository repository, Auditor auditor, Json json, SequenciaService sequencias,
                              VendaAvariaDesmobilizacao vendaAvaria) {
        super(repository, auditor, "mobilizacao");
        this.json = json;
        this.sequencias = sequencias;
        this.vendaAvaria = vendaAvaria;
    }

    @Override
    protected Mobilizacao nova() {
        return new Mobilizacao();
    }

    /** A venda/avaria da desmobilização é gravada junto: se ela falhar, nada é salvo. */
    @Override
    @io.micronaut.transaction.annotation.Transactional
    public MobilizacaoResponseDTO criar(Sessao sessao, MobilizacaoRequestDTO r) {
        MobilizacaoResponseDTO salva = super.criar(sessao, r);
        if (r.vendaAvaria() != null) vendaAvaria.criar(sessao, r.tipo(), r.vendaAvaria());
        return salva;
    }

    @Override
    protected void aplicar(Mobilizacao entidade, MobilizacaoRequestDTO r) {
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.horimetro() != null) entidade.setHorimetro(Conv.decimal(r.horimetro(), "horimetro"));
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.contratoId() != null) entidade.setContratoId(Conv.longo(r.contratoId(), "contrato_id"));
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.data() != null) entidade.setData(Conv.data(r.data(), "data"));
        if (r.localOrigem() != null) entidade.setLocalOrigem(r.localOrigem());
        if (r.localDestino() != null) entidade.setLocalDestino(r.localDestino());
        if (r.km() != null) entidade.setKm(Conv.decimal(r.km(), "km"));
        if (r.responsavel() != null) entidade.setResponsavel(r.responsavel());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
        if (r.checklistId() != null) entidade.setChecklistId(r.checklistId());
        if (r.checklists() != null) entidade.setChecklists(json.paraTexto(r.checklists()));
        if (r.estepe() != null) entidade.setEstepe(r.estepe());
        if (r.fotos() != null) entidade.setFotos(json.paraTexto(r.fotos()));
        if (r.pneusPorEixo() != null) entidade.setPneusPorEixo(json.paraTexto(r.pneusPorEixo()));
        if (r.ciclo() != null) entidade.setCiclo(r.ciclo());
        if (r.dataChegada() != null) entidade.setDataChegada(Conv.data(r.dataChegada(), "data_chegada"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.marcaModelo() != null) entidade.setMarcaModelo(r.marcaModelo());
        if (r.ano() != null) entidade.setAno(r.ano());
        if (r.tipoEquipamento() != null) entidade.setTipoEquipamento(r.tipoEquipamento());
        if (r.contratante() != null) entidade.setContratante(r.contratante());
    }

    @Override
    protected MobilizacaoResponseDTO responder(Mobilizacao entidade) {
        return new MobilizacaoResponseDTO(entidade.getId(),
                entidade.getPlaca(),
                entidade.getHorimetro(),
                entidade.getNumero(),
                entidade.getEquipamentoId(),
                entidade.getContratoId(),
                entidade.getTipo(),
                entidade.getData(),
                entidade.getLocalOrigem(),
                entidade.getLocalDestino(),
                entidade.getKm(),
                entidade.getResponsavel(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                entidade.getChecklistId(),
                json.paraObjeto(entidade.getChecklists()),
                entidade.getEstepe(),
                json.paraObjeto(entidade.getFotos()),
                json.paraObjeto(entidade.getPneusPorEixo()),
                entidade.getCiclo(),
                entidade.getDataChegada(),
                entidade.getStatus(),
                entidade.getMarcaModelo(),
                entidade.getAno(),
                entidade.getTipoEquipamento(),
                entidade.getContratante());
    }

    @Override
    protected Long idDe(Mobilizacao entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Mobilizacao entidade) {
        return "Mobilizacao " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(Mobilizacao entidade, MobilizacaoRequestDTO r, Sessao sessao) {
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "MOB"));
        }

    }
}
