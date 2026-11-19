package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.pneuhistorico.PneuHistorico;
import br.com.iloca.cadastros.common.pneuhistorico.PneuHistoricoRequestDTO;
import br.com.iloca.cadastros.common.pneuhistorico.PneuHistoricoResponseDTO;
import br.com.iloca.cadastros.repositories.PneuHistoricoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.cadastros.repositories.PneuRepository;

@Singleton
public class PneuHistoricoService extends CrudService<PneuHistorico, Long, PneuHistoricoRequestDTO, PneuHistoricoResponseDTO> {

    private final PneuRepository repoPneu;

    public PneuHistoricoService(PneuHistoricoRepository repository, Auditor auditor, PneuRepository repoPneu) {
        super(repository, auditor, "pneus");
        this.repoPneu = repoPneu;
    }

    @Override
    protected PneuHistorico nova() {
        return new PneuHistorico();
    }

    @Override
    protected void aplicar(PneuHistorico entidade, PneuHistoricoRequestDTO r) {
        if (r.pneuId() != null) entidade.setPneuId(r.pneuId());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.data() != null) entidade.setData(Conv.dataHora(r.data(), "data"));
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.usuario() != null) entidade.setUsuario(r.usuario());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.osId() != null) entidade.setOsId(r.osId());
        if (r.romaneioId() != null) entidade.setRomaneioId(Conv.longo(r.romaneioId(), "romaneio_id"));
    }

    @Override
    protected PneuHistoricoResponseDTO responder(PneuHistorico entidade) {
        return new PneuHistoricoResponseDTO(entidade.getId(),
                entidade.getPneuId(),
                entidade.getTipo(),
                entidade.getData(),
                entidade.getDescricao(),
                entidade.getUsuario(),
                entidade.getPlaca(),
                entidade.getOsId(),
                entidade.getRomaneioId());
    }

    @Override
    protected Long idDe(PneuHistorico entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(PneuHistorico entidade) {
        return "PneuHistorico " + entidade.getId() + " - " + entidade.getDescricao();
    }

    @Override
    protected void antesDeCriar(PneuHistorico entidade, PneuHistoricoRequestDTO r, Sessao sessao) {
        if (entidade.getPneuId() == null || entidade.getPneuId().isBlank()) throw ApiException.invalido("Informe o campo pneu_id.");
        if (entidade.getTipo() == null || entidade.getTipo().isBlank()) throw ApiException.invalido("Informe o campo tipo.");
        if (entidade.getPneuId() != null) {
            repoPneu.findByIdAndEmpresaId(entidade.getPneuId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: pneu_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(PneuHistorico entidade, PneuHistoricoRequestDTO r, Sessao sessao) {
        if (entidade.getPneuId() != null) {
            repoPneu.findByIdAndEmpresaId(entidade.getPneuId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: pneu_id."));
        }
    }
}
