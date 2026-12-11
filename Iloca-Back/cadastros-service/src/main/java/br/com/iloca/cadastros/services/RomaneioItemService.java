package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.romaneioitem.RomaneioItem;
import br.com.iloca.cadastros.common.romaneioitem.RomaneioItemRequestDTO;
import br.com.iloca.cadastros.common.romaneioitem.RomaneioItemResponseDTO;
import br.com.iloca.cadastros.repositories.RomaneioItemRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.cadastros.repositories.RomaneioRepository;
import br.com.iloca.cadastros.repositories.PneuRepository;

@Singleton
public class RomaneioItemService extends CrudService<RomaneioItem, Long, RomaneioItemRequestDTO, RomaneioItemResponseDTO> {

    private final RomaneioRepository repoRomaneio;
    private final PneuRepository repoPneu;

    public RomaneioItemService(RomaneioItemRepository repository, Auditor auditor, RomaneioRepository repoRomaneio, PneuRepository repoPneu) {
        super(repository, auditor, "pneus");
        this.repoRomaneio = repoRomaneio;
        this.repoPneu = repoPneu;
    }

    /** Romaneio de reforma (ver, lançar, retorno) exige "pneus:romaneio", além do módulo pneus. */
    @Override
    protected void exigirExtra(Sessao sessao, Acao acao) {
        sessao.exigirAcao(AcoesPermissao.PNEUS_ROMANEIO, "ver ou lançar romaneios de reforma de pneus");
    }

    @Override
    protected RomaneioItem nova() {
        return new RomaneioItem();
    }

    @Override
    protected void aplicar(RomaneioItem entidade, RomaneioItemRequestDTO r) {
        if (r.romaneioId() != null) entidade.setRomaneioId(Conv.longo(r.romaneioId(), "romaneio_id"));
        if (r.pneuId() != null) entidade.setPneuId(r.pneuId());
        if (r.resultado() != null) entidade.setResultado(r.resultado());
        if (r.pctBorracha() != null) entidade.setPctBorracha(Conv.inteiro(r.pctBorracha(), "pct_borracha"));
        if (r.valorReforma() != null) entidade.setValorReforma(Conv.decimal(r.valorReforma(), "valor_reforma"));
        if (r.observacao() != null) entidade.setObservacao(r.observacao());
    }

    @Override
    protected RomaneioItemResponseDTO responder(RomaneioItem entidade) {
        return new RomaneioItemResponseDTO(entidade.getId(),
                entidade.getRomaneioId(),
                entidade.getPneuId(),
                entidade.getResultado(),
                entidade.getPctBorracha(),
                entidade.getValorReforma(),
                entidade.getObservacao());
    }

    @Override
    protected Long idDe(RomaneioItem entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(RomaneioItem entidade, RomaneioItemRequestDTO r, Sessao sessao) {
        if (entidade.getRomaneioId() == null) throw ApiException.invalido("Informe o campo romaneio_id.");
        if (entidade.getPneuId() == null || entidade.getPneuId().isBlank()) throw ApiException.invalido("Informe o campo pneu_id.");
        if (entidade.getRomaneioId() != null) {
            repoRomaneio.findByIdAndEmpresaId(entidade.getRomaneioId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: romaneio_id."));
        }
        if (entidade.getPneuId() != null) {
            repoPneu.findByIdAndEmpresaId(entidade.getPneuId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: pneu_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(RomaneioItem entidade, RomaneioItemRequestDTO r, Sessao sessao) {
        if (entidade.getRomaneioId() != null) {
            repoRomaneio.findByIdAndEmpresaId(entidade.getRomaneioId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: romaneio_id."));
        }
        if (entidade.getPneuId() != null) {
            repoPneu.findByIdAndEmpresaId(entidade.getPneuId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: pneu_id."));
        }
    }
}
