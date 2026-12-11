package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.manutencao.Manutencao;
import br.com.iloca.operacao.common.manutencao.ManutencaoRequestDTO;
import br.com.iloca.operacao.common.manutencao.ManutencaoResponseDTO;
import br.com.iloca.operacao.common.revisao.Revisao;
import br.com.iloca.operacao.repositories.ManutencaoRepository;
import br.com.iloca.operacao.repositories.RevisaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import io.micronaut.transaction.annotation.Transactional;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.util.Ids;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Singleton
public class ManutencaoService extends CrudService<Manutencao, String, ManutencaoRequestDTO, ManutencaoResponseDTO> {

    private final Json json;
    private final RevisaoRepository revisoes;

    private final PlanoManutencaoService plano;

    public ManutencaoService(ManutencaoRepository repository, Auditor auditor, Json json, RevisaoRepository revisoes,
                             PlanoManutencaoService plano) {
        super(repository, auditor, "manutencao");
        this.plano = plano;
        this.json = json;
        this.revisoes = revisoes;
    }

    @Override
    protected Manutencao nova() {
        return new Manutencao();
    }

    @Override
    protected void aplicar(Manutencao entidade, ManutencaoRequestDTO r) {
        if (r.pneus() != null) entidade.setPneus(json.paraTexto(r.pneus()));
        if (r.osNum() != null) entidade.setOsNum(r.osNum());
        if (r.finStatus() != null) entidade.setFinStatus(r.finStatus());
        if (r.eqId() != null) entidade.setEqId(r.eqId());
        if (r.eqLbl() != null) entidade.setEqLbl(r.eqLbl());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.en() != null) entidade.setEn(Conv.data(r.en(), "en"));
        if (r.sa() != null) entidade.setSa(Conv.data(r.sa(), "sa"));
        if (r.km() != null) entidade.setKm(Conv.decimal(r.km(), "km"));
        if (r.hr() != null) entidade.setHr(Conv.decimal(r.hr(), "hr"));
        if (r.pkm() != null) entidade.setPkm(Conv.decimal(r.pkm(), "pkm"));
        if (r.phr() != null) entidade.setPhr(Conv.decimal(r.phr(), "phr"));
        if (r.custo() != null) entidade.setCusto(r.custo());
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.resp() != null) entidade.setResp(r.resp());
        if (r.ob() != null) entidade.setOb(r.ob());
        if (r.lancs() != null) entidade.setLancs(json.paraTexto(r.lancs()));
        if (r.checklist() != null) entidade.setChecklist(json.paraTexto(r.checklist()));
        if (r.fotos() != null) entidade.setFotos(json.paraTexto(r.fotos()));
    }

    @Override
    protected ManutencaoResponseDTO responder(Manutencao entidade) {
        return new ManutencaoResponseDTO(entidade.getId(),
                json.paraObjeto(entidade.getPneus()),
                entidade.getOsNum(),
                entidade.getFinStatus(),
                entidade.getEqId(),
                entidade.getEqLbl(),
                entidade.getPlaca(),
                entidade.getTipo(),
                entidade.getEn(),
                entidade.getSa(),
                entidade.getKm(),
                entidade.getHr(),
                entidade.getPkm(),
                entidade.getPhr(),
                entidade.getCusto(),
                entidade.getStatus(),
                entidade.getResp(),
                entidade.getOb(),
                json.paraObjeto(entidade.getLancs()),
                json.paraObjeto(entidade.getChecklist()),
                json.paraObjeto(entidade.getFotos()));
    }

    @Override
    protected String idDe(Manutencao entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Manutencao entidade) {
        return "Manutencao " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(Manutencao entidade, ManutencaoRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        sincronizarAcompanhamento(entidade);
        plano.registrarDaOs(sessao, entidade, r.planoItens());
    }

    /** Mesma regra da tela: estes status contam como OS finalizada. */
    private static boolean finalizada(String status) {
        if (status == null) return false;
        String s = status.trim().toLowerCase();
        return s.equals("finalizada") || s.equals("pago") || s.equals("concluido") || s.equals("concluída") || s.equals("concluida");
    }

    /** Reabrir OS finalizada (voltar o status para aberta) exige "manutencao:reabrir". */
    @Override
    @Transactional
    public ManutencaoResponseDTO atualizar(Sessao sessao, String id, ManutencaoRequestDTO r) {
        if (r.status() != null && !finalizada(r.status())) {
            Manutencao atual = carregar(sessao.exigir(recurso(), Acao.EDITAR), id);
            if (finalizada(atual.getStatus())) sessao.exigirAcao(AcoesPermissao.MANUTENCAO_REABRIR, "reabrir OS finalizada");
        }
        return super.atualizar(sessao, id, r);
    }

    @Override
    protected void antesDeAtualizar(Manutencao entidade, ManutencaoRequestDTO r, Sessao sessao) {
        sincronizarAcompanhamento(entidade);
        plano.registrarDaOs(sessao, entidade, r.planoItens());
    }

    @Override
    protected void antesDeExcluir(Manutencao entidade, Sessao sessao) {
        plano.removerDaOs(entidade.getEmpresaId(), entidade.getId());
    }

    /**
     * Manutenção PREVENTIVA gera/atualiza sozinha o Acompanhamento de Revisão da placa: última revisão (km/hr),
     * intervalo (próxima - atual) e próxima revisão, sempre da preventiva mais recente.
     * Os dados de contato (motorista/responsável) e as leituras atuais são preservados.
     */
    private void sincronizarAcompanhamento(Manutencao m) {
        if (m.getTipo() == null || !m.getTipo().toUpperCase().contains("PREVENTIVA")) return;
        Long equipamentoId;
        try {
            equipamentoId = Long.valueOf(m.getEqId());
        } catch (RuntimeException e) {
            return; // placa sem equipamento cadastrado: não há o que acompanhar
        }
        if (m.getKm() == null && m.getHr() == null) return;

        // todos os acompanhamentos do veículo: os da frota e os antigos feitos com a placa digitada
        List<Revisao> existentes = new ArrayList<>(revisoes.findByEmpresaIdAndEquipamentoIdOrderByIdDesc(m.getEmpresaId(), equipamentoId));
        String placa = chavePlaca(m.getPlaca());
        if (!placa.isEmpty()) {
            for (Revisao r : revisoes.findByEmpresaIdOrderByIdDesc(m.getEmpresaId())) {
                if (r.getEquipamentoId() == null && json.paraObjeto(r.getObservacoes()) instanceof Map<?, ?> o
                        && placa.equals(chavePlaca(String.valueOf(o.get("placaManual"))))) existentes.add(r);
            }
        }
        if (existentes.isEmpty()) {
            Revisao nova = new Revisao();
            nova.setEmpresaId(m.getEmpresaId());
            nova.setTipo("Acompanhamento de revisão");
            atualizarRevisao(nova, m, equipamentoId);
            revisoes.save(nova);
            return;
        }
        for (Revisao revisao : existentes) {
            if (atualizarRevisao(revisao, m, equipamentoId)) revisoes.update(revisao);
        }
    }

    /** Aplica a preventiva no acompanhamento; devolve false se ele já é de uma preventiva mais nova. */
    private boolean atualizarRevisao(Revisao revisao, Manutencao m, Long equipamentoId) {
        Map<String, Object> dados = new LinkedHashMap<>();
        if (json.paraObjeto(revisao.getObservacoes()) instanceof Map<?, ?> atual) {
            atual.forEach((k, v) -> dados.put(String.valueOf(k), v));
        }
        // só a preventiva mais recente comanda o acompanhamento
        Object anterior = dados.get("ultimaOsData");
        LocalDate data = m.getEn() != null ? m.getEn() : LocalDate.now();
        if (anterior != null && m.getEn() != null) {
            try {
                if (LocalDate.parse(String.valueOf(anterior)).isAfter(data)) return false;
            } catch (RuntimeException ignorado) {
                // data antiga ilegível: segue e sobrescreve
            }
        }

        boolean mesmaOs = m.getOsNum() != null && m.getOsNum().equals(dados.get("ultimaOs"));
        boolean contatoDepois = revisao.getDataRealizacao() != null && revisao.getDataRealizacao().isAfter(data);
        leitura(dados, "kmAtual", m.getKm(), m.getPkm(), mesmaOs, contatoDepois);
        leitura(dados, "hrAtual", m.getHr(), m.getPhr(), mesmaOs, contatoDepois);

        dados.put("origem", "frota");
        dados.put("ultimaOs", m.getOsNum() == null ? "" : m.getOsNum());
        dados.put("ultimaOsData", data.toString());
        dados.put("placaManual", "");
        dados.put("intervaloKm", intervalo(m.getKm(), m.getPkm()));
        dados.put("intervaloHr", intervalo(m.getHr(), m.getPhr()));

        revisao.setEquipamentoId(equipamentoId);
        if (!contatoDepois) revisao.setDataRealizacao(data);
        revisao.setKmAtual(m.getKm());
        revisao.setKmProxima(m.getPkm());
        revisao.setHorasAtual(m.getHr());
        revisao.setHorasProxima(m.getPhr());
        revisao.setStatus("em_dia");
        revisao.setObservacoes(json.paraTexto(dados));
        return true;
    }

    /**
     * A leitura atual passa a ser a da OS. Só se mantém uma leitura maior quando ela é posterior à preventiva
     * (contato feito depois, ou a mesma OS sendo salva de novo com a leitura ainda dentro do prazo).
     */
    private static void leitura(Map<String, Object> dados, String chave, BigDecimal daOs, BigDecimal proxima,
                                boolean mesmaOs, boolean contatoDepois) {
        if (daOs == null) return;
        BigDecimal atual;
        try {
            atual = new BigDecimal(String.valueOf(dados.get(chave)).trim());
        } catch (NumberFormatException e) {
            atual = null;
        }
        boolean manter = atual != null && atual.compareTo(daOs) > 0
                && (contatoDepois || (mesmaOs && (proxima == null || atual.compareTo(proxima) < 0)));
        if (!manter) dados.put(chave, daOs.stripTrailingZeros().toPlainString());
    }

    private static String chavePlaca(String placa) {
        return placa == null ? "" : placa.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
    }

    /** Intervalo da revisão = próxima - atual (só quando ambos existem e o resultado é positivo). */
    private static String intervalo(BigDecimal atual, BigDecimal proxima) {
        if (atual == null || proxima == null) return "";
        BigDecimal dif = proxima.subtract(atual);
        return dif.signum() > 0 ? dif.stripTrailingZeros().toPlainString() : "";
    }
}
