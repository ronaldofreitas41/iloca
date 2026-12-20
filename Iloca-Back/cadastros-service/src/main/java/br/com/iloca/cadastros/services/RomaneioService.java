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
import br.com.iloca.cadastros.common.pneuhistorico.PneuHistorico;
import br.com.iloca.cadastros.repositories.PneuHistoricoRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.List;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.AcoesPermissao;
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
    private final PneuHistoricoRepository repoHistorico;
    private final Auditor auditoria;

    public RomaneioService(RomaneioRepository repository, Auditor auditor, SequenciaService sequencias,
                           RomaneioItemRepository repoItem, PneuRepository repoPneu,
                           PneuHistoricoRepository repoHistorico) {
        super(repository, auditor, "pneus");
        this.repository = repository;
        this.sequencias = sequencias;
        this.repoItem = repoItem;
        this.repoPneu = repoPneu;
        this.repoHistorico = repoHistorico;
        this.auditoria = auditor;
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

    /** Com "itens" é o retorno da reformadora; sem eles, edição comum do romaneio. */
    @Override
    @Transactional
    public RomaneioResponseDTO atualizar(Sessao sessao, Long id, RomaneioRequestDTO r) {
        if (r.itens() == null) return super.atualizar(sessao, id, r);
        Long tenant = sessao.exigir(recurso(), Acao.EDITAR);
        exigirExtra(sessao, Acao.EDITAR);
        sessao.exigirAcao(AcoesPermissao.PNEUS_ROMANEIO_RETORNO, "lançar o retorno de romaneios de reforma");
        Romaneio romaneio = carregar(tenant, id);
        if (!"aberto".equals(romaneio.getStatus())) throw ApiException.invalido("Este romaneio já teve o retorno concluído.");
        if (r.itens().isEmpty()) throw ApiException.invalido("Informe o resultado de ao menos um pneu.");
        List<RomaneioItem> itens = repoItem.findByEmpresaIdAndRomaneioIdOrderById(tenant, id);
        for (Object bruto : r.itens()) {
            if (!(bruto instanceof Map<?, ?> m)) throw ApiException.invalido("Item do retorno inválido.");
            Long itemId = Conv.longo(m.get("id"), "id do item");
            RomaneioItem item = itens.stream().filter(i -> i.getId().equals(itemId)).findFirst()
                    .orElseThrow(() -> ApiException.invalido("O item não pertence a este romaneio."));
            if (item.getResultado() != null) throw ApiException.invalido("O retorno deste pneu já foi lançado.");
            receber(sessao, romaneio, item, m);
        }
        // sem pneu aguardando, o romaneio sai das pendências
        if (itens.stream().allMatch(i -> i.getResultado() != null)) {
            romaneio.setStatus("retornado");
            romaneio.setRetornadoEm(LocalDateTime.now());
            repository.update(romaneio);
        }
        auditoria.registrar(sessao, "EDITAR", recurso(), id, "Retorno do romaneio " + romaneio.getNumero());
        return responder(romaneio);
    }

    private void receber(Sessao sessao, Romaneio romaneio, RomaneioItem item, Map<?, ?> m) {
        String resultado = String.valueOf(m.get("resultado"));
        if (!"reformado".equals(resultado) && !"recusado".equals(resultado)) {
            throw ApiException.invalido("O resultado deve ser reformado ou recusado.");
        }
        Integer borracha = Conv.inteiro(m.get("pct_borracha"), "pct_borracha");
        if (borracha != null && (borracha < 0 || borracha > 100)) throw ApiException.invalido("A % de borracha vai de 0 a 100.");
        BigDecimal valor = Conv.decimal(m.get("valor_reforma"), "valor_reforma");
        if (valor != null && valor.signum() < 0) throw ApiException.invalido("O valor da reforma não pode ser negativo.");

        // tipo (liso, borrachudo ou misto) em que o pneu voltou; atualiza o cadastro
        String modelo = m.get("modelo") == null ? "" : String.valueOf(m.get("modelo")).trim();
        if (!modelo.isEmpty() && !List.of("Liso", "Borrachudo", "Misto").contains(modelo)) {
            throw ApiException.invalido("O tipo do pneu deve ser Liso, Borrachudo ou Misto.");
        }

        item.setResultado(resultado);
        item.setPctBorracha(borracha);
        item.setValorReforma(valor == null ? null : valor.setScale(2, RoundingMode.HALF_UP));
        repoItem.update(item);

        Pneu pneu = repoPneu.findByIdAndEmpresaId(item.getPneuId(), item.getEmpresaId())
                .orElseThrow(() -> ApiException.invalido("Pneu do romaneio não encontrado."));
        if (borracha != null) pneu.setPctBorracha(borracha);
        if ("reformado".equals(resultado)) {
            Integer reformas = Conv.inteiro(m.get("reformas"), "reformas");
            pneu.setReformas(reformas != null ? reformas : (pneu.getReformas() == null ? 0 : pneu.getReformas()) + 1);
            pneu.setCondicao("reformado");
            if (!modelo.isEmpty()) pneu.setModelo(modelo);
        } else {
            // recusado pela reformadora não é pneu bom: sai do estoque até ser inutilizado ou devolvido manualmente
            pneu.setSituacao("recusado");
            pneu.setStatus("recusado");
        }
        repoPneu.update(pneu);

        PneuHistorico historico = new PneuHistorico();
        historico.setEmpresaId(item.getEmpresaId());
        historico.setPneuId(pneu.getId());
        historico.setTipo("retorno_reforma");
        historico.setDescricao("Retorno do romaneio " + romaneio.getNumero() + ": " + resultado
                + ("reformado".equals(resultado) && !modelo.isEmpty() ? " (" + modelo.toLowerCase() + ")" : ""));
        historico.setUsuario(sessao.nome());
        historico.setRomaneioId(romaneio.getId());
        repoHistorico.save(historico);
    }

    /** Romaneio de reforma (ver, lançar, retorno) exige "pneus:romaneio", além do módulo pneus. */
    @Override
    protected void exigirExtra(Sessao sessao, Acao acao) {
        sessao.exigirAcao(AcoesPermissao.PNEUS_ROMANEIO, "ver ou lançar romaneios de reforma de pneus");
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
