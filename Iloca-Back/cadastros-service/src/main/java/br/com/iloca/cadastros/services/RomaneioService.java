package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.romaneio.Romaneio;
import br.com.iloca.cadastros.common.romaneio.RomaneioRequestDTO;
import br.com.iloca.cadastros.common.romaneio.RomaneioResponseDTO;
import br.com.iloca.cadastros.repositories.RomaneioRepository;
import br.com.iloca.cadastros.common.pneu.Pneu;
import br.com.iloca.cadastros.common.romaneioitem.RomaneioItem;
import br.com.iloca.cadastros.repositories.PneuRepository;
import br.com.iloca.cadastros.repositories.RomaneioItemRepository;
import br.com.iloca.shared.security.Acao;
import io.micronaut.transaction.annotation.Transactional;
import java.util.LinkedHashSet;
import java.util.List;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;

@Singleton
public class RomaneioService extends CrudService<Romaneio, Long, RomaneioRequestDTO, RomaneioResponseDTO> {

    private final SequenciaService sequencias;

    private final RomaneioRepository repository;
    private final RomaneioItemRepository repoItem;
    private final PneuRepository repoPneu;

    public RomaneioService(RomaneioRepository repository, Auditor auditor, SequenciaService sequencias,
                           RomaneioItemRepository repoItem, PneuRepository repoPneu) {
        super(repository, auditor, "pneus");
        this.repository = repository;
        this.sequencias = sequencias;
        this.repoItem = repoItem;
        this.repoPneu = repoPneu;
    }

    /** Grava o romaneio e um item para cada pneu selecionado, na mesma transação. */
    @Override
    @Transactional
    public RomaneioResponseDTO criar(Sessao sessao, RomaneioRequestDTO r) {
        RomaneioResponseDTO criado = super.criar(sessao, r);
        if (r.pneuIds() == null || r.pneuIds().isEmpty()) return criado;
        Long tenant = sessao.exigir(recurso(), Acao.EDITAR);
        for (String pneuId : new LinkedHashSet<>(r.pneuIds())) {
            validarSaida(tenant, pneuId);
            RomaneioItem item = new RomaneioItem();
            item.setEmpresaId(tenant);
            item.setRomaneioId(criado.id());
            item.setPneuId(pneuId);
            repoItem.save(item);
        }
        return responder(carregar(tenant, criado.id()));
    }

    /** Só sai para reforma pneu da empresa, em estoque e que não esteja em outro romaneio aberto. */
    private void validarSaida(Long tenant, String pneuId) {
        Pneu pneu = repoPneu.findByIdAndEmpresaId(pneuId, tenant)
                .orElseThrow(() -> ApiException.invalido("Vínculo inválido: pneu_ids."));
        if (!"estoque".equals(pneu.getSituacao())) {
            throw ApiException.invalido("O pneu " + pneu.getNumero() + " não está em estoque.");
        }
        boolean emReforma = repoItem.findByEmpresaIdAndPneuId(tenant, pneuId).stream()
                .anyMatch(i -> i.getResultado() == null && repository.findByIdAndEmpresaId(i.getRomaneioId(), tenant)
                        .map(outro -> "aberto".equals(outro.getStatus())).orElse(false));
        if (emReforma) throw ApiException.invalido("O pneu " + pneu.getNumero() + " já está em um romaneio aberto.");
    }

    @Override
    protected void antesDeAtualizar(Romaneio entidade, RomaneioRequestDTO r, Sessao sessao) {
        if (r.itens() != null) throw ApiException.invalido("O lançamento do retorno do romaneio ainda não está disponível.");
    }

    @Override
    protected Romaneio nova() {
        return new Romaneio();
    }

    @Override
    protected void aplicar(Romaneio entidade, RomaneioRequestDTO r) {
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.reformadora() != null) entidade.setReformadora(r.reformadora());
        if (r.dataSaida() != null) entidade.setDataSaida(Conv.data(r.dataSaida(), "data_saida"));
        if (r.previsaoRetorno() != null) entidade.setPrevisaoRetorno(Conv.data(r.previsaoRetorno(), "previsao_retorno"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoPor() != null) entidade.setCriadoPor(r.criadoPor());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.retornadoEm() != null) entidade.setRetornadoEm(Conv.dataHora(r.retornadoEm(), "retornado_em"));
    }

    @Override
    protected RomaneioResponseDTO responder(Romaneio entidade) {
        return new RomaneioResponseDTO(entidade.getId(),
                entidade.getNumero(),
                entidade.getReformadora(),
                entidade.getDataSaida(),
                entidade.getPrevisaoRetorno(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoPor(),
                entidade.getCriadoEm(),
                entidade.getRetornadoEm(),
                itensDe(entidade));
    }

    private List<RomaneioResponseDTO.Item> itensDe(Romaneio romaneio) {
        Long tenant = romaneio.getEmpresaId();
        return repoItem.findByEmpresaIdAndRomaneioIdOrderById(tenant, romaneio.getId()).stream()
                .map(i -> new RomaneioResponseDTO.Item(i.getId(), i.getPneuId(), i.getResultado(), i.getPctBorracha(), i.getValorReforma(),
                        repoPneu.findByIdAndEmpresaId(i.getPneuId(), tenant).map(PneuService::paraResposta).orElse(null)))
                .toList();
    }

    @Override
    protected Long idDe(Romaneio entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Romaneio entidade) {
        return "Romaneio " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(Romaneio entidade, RomaneioRequestDTO r, Sessao sessao) {
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "ROM"));
        }

    }
}
