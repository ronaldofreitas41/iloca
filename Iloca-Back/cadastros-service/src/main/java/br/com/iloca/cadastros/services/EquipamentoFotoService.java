package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFoto;
import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFotoRequestDTO;
import br.com.iloca.cadastros.common.equipamentofoto.EquipamentoFotoResponseDTO;
import br.com.iloca.cadastros.repositories.EquipamentoFotoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.cadastros.repositories.EquipamentoRepository;

@Singleton
public class EquipamentoFotoService extends CrudService<EquipamentoFoto, Long, EquipamentoFotoRequestDTO, EquipamentoFotoResponseDTO> {

    private final EquipamentoRepository repoEquipamento;

    public EquipamentoFotoService(EquipamentoFotoRepository repository, Auditor auditor, EquipamentoRepository repoEquipamento) {
        super(repository, auditor, "frota");
        this.repoEquipamento = repoEquipamento;
    }

    @Override
    protected EquipamentoFoto nova() {
        return new EquipamentoFoto();
    }

    @Override
    protected void aplicar(EquipamentoFoto entidade, EquipamentoFotoRequestDTO r) {
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.posicao() != null) entidade.setPosicao(r.posicao());
        if (r.imagem() != null) entidade.setImagem(r.imagem());
    }

    @Override
    protected EquipamentoFotoResponseDTO responder(EquipamentoFoto entidade) {
        return new EquipamentoFotoResponseDTO(entidade.getId(),
                entidade.getEquipamentoId(),
                entidade.getPosicao(),
                entidade.getImagem());
    }

    @Override
    protected Long idDe(EquipamentoFoto entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(EquipamentoFoto entidade, EquipamentoFotoRequestDTO r, Sessao sessao) {
        if (entidade.getEquipamentoId() == null) throw ApiException.invalido("Informe o campo equipamento_id.");
        if (entidade.getPosicao() == null || entidade.getPosicao().isBlank()) throw ApiException.invalido("Informe o campo posicao.");
        if (entidade.getImagem() == null || entidade.getImagem().isBlank()) throw ApiException.invalido("Informe o campo imagem.");
        if (entidade.getEquipamentoId() != null) {
            repoEquipamento.findByIdAndEmpresaId(entidade.getEquipamentoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: equipamento_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(EquipamentoFoto entidade, EquipamentoFotoRequestDTO r, Sessao sessao) {
        if (entidade.getEquipamentoId() != null) {
            repoEquipamento.findByIdAndEmpresaId(entidade.getEquipamentoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: equipamento_id."));
        }
    }
}
