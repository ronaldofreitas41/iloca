package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.revisao.Revisao;
import br.com.iloca.operacao.common.revisao.RevisaoRequestDTO;
import br.com.iloca.operacao.common.revisao.RevisaoResponseDTO;
import br.com.iloca.operacao.repositories.RevisaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class RevisaoService extends CrudService<Revisao, Long, RevisaoRequestDTO, RevisaoResponseDTO> {


    public RevisaoService(RevisaoRepository repository, Auditor auditor) {
        super(repository, auditor, "acomp_revisao");

    }

    @Override
    protected Revisao nova() {
        return new Revisao();
    }

    @Override
    protected void aplicar(Revisao entidade, RevisaoRequestDTO r) {
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.kmAtual() != null) entidade.setKmAtual(Conv.decimal(r.kmAtual(), "km_atual"));
        if (r.kmProxima() != null) entidade.setKmProxima(Conv.decimal(r.kmProxima(), "km_proxima"));
        if (r.horasAtual() != null) entidade.setHorasAtual(Conv.decimal(r.horasAtual(), "horas_atual"));
        if (r.horasProxima() != null) entidade.setHorasProxima(Conv.decimal(r.horasProxima(), "horas_proxima"));
        if (r.dataRealizacao() != null) entidade.setDataRealizacao(Conv.data(r.dataRealizacao(), "data_realizacao"));
        if (r.dataProxima() != null) entidade.setDataProxima(Conv.data(r.dataProxima(), "data_proxima"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
    }

    @Override
    protected RevisaoResponseDTO responder(Revisao entidade) {
        return new RevisaoResponseDTO(entidade.getId(),
                entidade.getEquipamentoId(),
                entidade.getTipo(),
                entidade.getKmAtual(),
                entidade.getKmProxima(),
                entidade.getHorasAtual(),
                entidade.getHorasProxima(),
                entidade.getDataRealizacao(),
                entidade.getDataProxima(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoEm());
    }

    @Override
    protected Long idDe(Revisao entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(Revisao entidade, RevisaoRequestDTO r, Sessao sessao) {


    }
}
