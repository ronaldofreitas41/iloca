package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.pneu.Pneu;
import br.com.iloca.cadastros.common.pneu.PneuResponseDTO;
import br.com.iloca.cadastros.common.pneuhistorico.PneuHistorico;
import br.com.iloca.cadastros.common.romaneio.Romaneio;
import br.com.iloca.cadastros.common.romaneioitem.RomaneioItem;
import br.com.iloca.cadastros.repositories.PneuHistoricoRepository;
import br.com.iloca.cadastros.repositories.PneuRepository;
import br.com.iloca.cadastros.repositories.RomaneioItemRepository;
import br.com.iloca.cadastros.repositories.RomaneioRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Hoje;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.time.LocalDateTime;
import java.util.List;

/** Saída por inutilização e retorno ao estoque de um pneu, cada um com a sua permissão. */
@Singleton
public class PneuMovimentoService {

    private static final String RECURSO = "pneus";

    private final PneuRepository pneus;
    private final PneuHistoricoRepository historico;
    private final RomaneioItemRepository itens;
    private final RomaneioRepository romaneios;
    private final Auditor auditor;

    public PneuMovimentoService(PneuRepository pneus, PneuHistoricoRepository historico, RomaneioItemRepository itens,
                                RomaneioRepository romaneios, Auditor auditor) {
        this.pneus = pneus;
        this.historico = historico;
        this.itens = itens;
        this.romaneios = romaneios;
        this.auditor = auditor;
    }

    @Transactional
    public PneuResponseDTO inutilizar(Sessao s, String id, String motivo) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        s.exigirAcao(AcoesPermissao.PNEUS_INUTILIZAR, "dar saída de pneu por inutilização");
        String texto = motivo == null ? "" : motivo.trim();
        if (texto.length() < 5) throw ApiException.invalido("Informe o motivo (mínimo 5 caracteres).");
        Pneu pneu = carregar(tenant, id);
        if (!"estoque".equals(pneu.getSituacao())) throw ApiException.invalido("Só pneu em estoque pode ser inutilizado.");
        if (!abertosDoPneu(tenant, id).isEmpty()) throw ApiException.invalido("O pneu está em um romaneio de reforma aberto.");

        pneu.setSituacao("inutilizado");
        pneu.setStatus("inutilizado");
        pneu.setDataSaida(Hoje.data());
        pneu.setObservacao(juntar(pneu.getObservacao(), "Inutilizado: " + texto));
        pneus.update(pneu);
        registrar(s, pneu, "saida_inutilizacao", "Saída por inutilização: " + texto, null);
        auditor.registrar(s, "INUTILIZAR", RECURSO, pneu.getId(), "Pneu " + pneu.getNumero() + " inutilizado: " + texto);
        return PneuService.paraResposta(pneu);
    }

    /** Pneu instalado sai do veículo; pneu em romaneio aberto (sem retorno lançado) sai do romaneio. */
    @Transactional
    public PneuResponseDTO voltarEstoque(Sessao s, String id) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        s.exigirAcao(AcoesPermissao.PNEUS_RETORNO_ESTOQUE, "voltar pneus para o estoque");
        Pneu pneu = carregar(tenant, id);
        List<RomaneioItem> abertos = abertosDoPneu(tenant, id);
        String descricao;
        Long romaneioId = null;
        if ("instalado".equals(pneu.getSituacao())) {
            descricao = "Retorno ao estoque (retirado do veículo " + (pneu.getPlaca() == null ? "-" : pneu.getPlaca()) + ")";
            pneu.setPlaca(null);
        } else if ("estoque".equals(pneu.getSituacao()) && !abertos.isEmpty()) {
            RomaneioItem item = abertos.get(0);
            romaneioId = item.getRomaneioId();
            itens.deleteByIdAndEmpresaId(item.getId(), tenant);
            fecharSeConcluido(tenant, romaneioId);
            descricao = "Retirado do romaneio de reforma e devolvido ao estoque";
        } else {
            throw ApiException.invalido("Só volta para o estoque pneu instalado ou em romaneio de reforma aberto.");
        }
        pneu.setSituacao("estoque");
        pneu.setStatus("estoque");
        pneus.update(pneu);
        registrar(s, pneu, "retorno_estoque", descricao, romaneioId);
        auditor.registrar(s, "RETORNO_ESTOQUE", RECURSO, pneu.getId(), "Pneu " + pneu.getNumero() + ": " + descricao);
        return PneuService.paraResposta(pneu);
    }

    private Pneu carregar(Long tenant, String id) {
        return pneus.findByIdAndEmpresaId(id, tenant).orElseThrow(() -> ApiException.naoEncontrado("Pneu não encontrado."));
    }

    /** Itens do pneu em romaneio ainda aberto e sem retorno lançado. */
    private List<RomaneioItem> abertosDoPneu(Long tenant, String pneuId) {
        return itens.findByEmpresaIdAndPneuId(tenant, pneuId).stream()
                .filter(i -> i.getResultado() == null)
                .filter(i -> romaneios.findByIdAndEmpresaId(i.getRomaneioId(), tenant).map(r -> "aberto".equals(r.getStatus())).orElse(false))
                .toList();
    }

    /** Se todos os pneus que ficaram já têm retorno, o romaneio sai das pendências. */
    private void fecharSeConcluido(Long tenant, Long romaneioId) {
        List<RomaneioItem> restantes = itens.findByEmpresaIdAndRomaneioIdOrderById(tenant, romaneioId);
        if (restantes.isEmpty() || !restantes.stream().allMatch(i -> i.getResultado() != null)) return;
        romaneios.findByIdAndEmpresaId(romaneioId, tenant).ifPresent((Romaneio r) -> {
            r.setStatus("retornado");
            r.setRetornadoEm(LocalDateTime.now());
            romaneios.update(r);
        });
    }

    private void registrar(Sessao s, Pneu pneu, String tipo, String descricao, Long romaneioId) {
        PneuHistorico h = new PneuHistorico();
        h.setEmpresaId(pneu.getEmpresaId());
        h.setPneuId(pneu.getId());
        h.setTipo(tipo);
        h.setDescricao(descricao);
        h.setUsuario(s.nome());
        h.setPlaca(pneu.getPlaca());
        h.setRomaneioId(romaneioId);
        historico.save(h);
    }

    private static String juntar(String atual, String novo) {
        return atual == null || atual.isBlank() ? novo : atual + "\n" + novo;
    }
}
