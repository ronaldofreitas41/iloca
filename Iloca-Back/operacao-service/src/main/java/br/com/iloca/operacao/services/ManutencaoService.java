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
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.util.Ids;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Singleton
public class ManutencaoService extends CrudService<Manutencao, String, ManutencaoRequestDTO, ManutencaoResponseDTO> {

    private final Json json;
    private final RevisaoRepository revisoes;

    public ManutencaoService(ManutencaoRepository repository, Auditor auditor, Json json, RevisaoRepository revisoes) {
        super(repository, auditor, "manutencao");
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
    }

    @Override
    protected void antesDeAtualizar(Manutencao entidade, ManutencaoRequestDTO r, Sessao sessao) {
        sincronizarAcompanhamento(entidade);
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

        List<Revisao> existentes = revisoes.findByEmpresaIdAndEquipamentoIdOrderByIdDesc(m.getEmpresaId(), equipamentoId);
        Revisao revisao = existentes.isEmpty() ? null : existentes.get(0);

        Map<String, Object> dados = new LinkedHashMap<>();
        if (revisao != null && json.paraObjeto(revisao.getObservacoes()) instanceof Map<?, ?> atual) {
            atual.forEach((k, v) -> dados.put(String.valueOf(k), v));
        }
        // só a preventiva mais recente comanda o acompanhamento
        Object anterior = dados.get("ultimaOsData");
        LocalDate data = m.getEn();
        if (anterior != null && data != null) {
            try {
                if (LocalDate.parse(String.valueOf(anterior)).isAfter(data)) return;
            } catch (RuntimeException ignorado) {
                // data antiga ilegível: segue e sobrescreve
            }
        }

        dados.put("origem", "frota");
        dados.put("ultimaOs", m.getOsNum() == null ? "" : m.getOsNum());
        if (data != null) dados.put("ultimaOsData", data.toString());
        dados.put("intervaloKm", intervalo(m.getKm(), m.getPkm()));
        dados.put("intervaloHr", intervalo(m.getHr(), m.getPhr()));
        dados.putIfAbsent("kmAtual", m.getKm() == null ? "" : m.getKm().stripTrailingZeros().toPlainString());
        dados.putIfAbsent("hrAtual", m.getHr() == null ? "" : m.getHr().stripTrailingZeros().toPlainString());

        boolean nova = revisao == null;
        if (nova) {
            revisao = new Revisao();
            revisao.setEmpresaId(m.getEmpresaId());
            revisao.setEquipamentoId(equipamentoId);
            revisao.setTipo("Acompanhamento de revisão");
            revisao.setDataRealizacao(data != null ? data : LocalDate.now());
        }
        revisao.setKmAtual(m.getKm());
        revisao.setKmProxima(m.getPkm());
        revisao.setHorasAtual(m.getHr());
        revisao.setHorasProxima(m.getPhr());
        revisao.setStatus("em_dia");
        revisao.setObservacoes(json.paraTexto(dados));
        if (nova) revisoes.save(revisao);
        else revisoes.update(revisao);
    }

    /** Intervalo da revisão = próxima - atual (só quando ambos existem e o resultado é positivo). */
    private static String intervalo(BigDecimal atual, BigDecimal proxima) {
        if (atual == null || proxima == null) return "";
        BigDecimal dif = proxima.subtract(atual);
        return dif.signum() > 0 ? dif.stripTrailingZeros().toPlainString() : "";
    }
}
