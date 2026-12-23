package br.com.iloca.operacao.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.operacao.common.revisao.Revisao;
import br.com.iloca.operacao.common.revisao.RevisaoRequestDTO;
import br.com.iloca.operacao.common.revisao.RevisaoResponseDTO;
import br.com.iloca.operacao.repositories.RevisaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import br.com.iloca.shared.util.Json;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Singleton
public class RevisaoService extends CrudService<Revisao, Long, RevisaoRequestDTO, RevisaoResponseDTO> {

    private final PlanoManutencaoService plano;
    private final Json json;

    public RevisaoService(RevisaoRepository repository, Auditor auditor, PlanoManutencaoService plano, Json json) {
        super(repository, auditor, "acomp_revisao");
        this.plano = plano;
        this.json = json;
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

    /** Na listagem, a próxima revisão dos veículos com plano vem do plano, calculada agora (uma consulta só). */
    @Override
    @Transactional
    public List<RevisaoResponseDTO> listar(Sessao sessao) {
        List<RevisaoResponseDTO> lista = super.listar(sessao).stream()
                .filter(r -> sessao.temFuncao(funcaoDo(r.equipamentoId(), r.observacoes()))).toList();
        Map<Long, PlanoManutencaoService.Proxima> proximas = plano.proximas(sessao.exigir(recurso(), Acao.VER));
        return lista.stream().map(r -> comPlano(r, proximas)).toList();
    }

    @Override
    @Transactional
    public RevisaoResponseDTO buscar(Sessao sessao, Long id) {
        RevisaoResponseDTO r = super.buscar(sessao, id);
        sessao.exigirFuncao(funcaoDo(r.equipamentoId(), r.observacoes()));
        return comPlano(r, plano.proximas(sessao.exigir(recurso(), Acao.VER)));
    }

    /**
     * Veículo da frota com plano de manutenção: o plano prevalece. Próxima revisão = item que vence primeiro,
     * intervalo = próxima - base, e o status gravado é ignorado (o vencimento sai da conta), para que um
     * "vencida" antigo não continue alertando depois da preventiva.
     */
    private RevisaoResponseDTO comPlano(RevisaoResponseDTO r, Map<Long, PlanoManutencaoService.Proxima> proximas) {
        PlanoManutencaoService.Proxima p = r.equipamentoId() == null ? null : proximas.get(r.equipamentoId());
        if (p == null) return r;
        Map<String, Object> dados = new LinkedHashMap<>();
        if (json.paraObjeto(r.observacoes()) instanceof Map<?, ?> atual) atual.forEach((k, v) -> dados.put(String.valueOf(k), v));
        dados.put("intervaloKm", diferenca(r.kmAtual(), p.km()));
        dados.put("intervaloHr", diferenca(r.horasAtual(), p.hr()));
        return new RevisaoResponseDTO(r.id(), r.equipamentoId(), r.tipo(), r.kmAtual(), p.km(), r.horasAtual(), p.hr(),
                r.dataRealizacao(), r.dataProxima(), "em_dia", json.paraTexto(dados), r.criadoEm());
    }

    private static String diferenca(BigDecimal base, BigDecimal proxima) {
        if (base == null || proxima == null) return "";
        BigDecimal dif = proxima.subtract(base);
        return dif.signum() > 0 ? dif.stripTrailingZeros().toPlainString() : "";
    }

    @Override
    protected Long idDe(Revisao entidade) {
        return entidade.getId();
    }

    /** Acompanhamento da frota nunca é excluído: sai do painel só com a venda ou a exclusão do veículo. Terceiro pode. */
    @Override
    protected void antesDeExcluir(Revisao entidade, Sessao sessao) {
        exigirPlano(entidade, sessao);
        if (ehDaFrota(entidade.getEquipamentoId(), entidade.getObservacoes())) {
            throw ApiException.conflito("Acompanhamento de veículo da frota não pode ser excluído. "
                    + "Ele sai do painel quando o veículo for vendido ou excluído.");
        }
    }

    /**
     * Origem "frota"; ou registro anterior ao campo origem (sem ele) ligado a um veículo e sem placa digitada,
     * que também é da frota cadastrada.
     */
    private boolean ehDaFrota(Long equipamentoId, String observacoes) {
        Map<?, ?> dados = json.paraObjeto(observacoes) instanceof Map<?, ?> m ? m : Map.of();
        Object origem = dados.get("origem");
        if (origem != null && !String.valueOf(origem).isBlank()) return "frota".equals(origem);
        Object placaManual = dados.get("placaManual");
        return equipamentoId != null && (placaManual == null || String.valueOf(placaManual).isBlank());
    }

    @Override
    protected void antesDeCriar(Revisao entidade, RevisaoRequestDTO r, Sessao sessao) {
        exigirPlano(entidade, sessao);
    }

    /** Confere a origem gravada antes da alteração; a nova é conferida em antesDeAtualizar. */
    @Override
    @Transactional
    public RevisaoResponseDTO atualizar(Sessao sessao, Long id, RevisaoRequestDTO r) {
        exigirPlano(carregar(sessao.exigir(recurso(), Acao.EDITAR), id), sessao);
        return super.atualizar(sessao, id, r);
    }

    @Override
    protected void antesDeAtualizar(Revisao entidade, RevisaoRequestDTO r, Sessao sessao) {
        exigirPlano(entidade, sessao);
    }

    /** Frota própria e terceiros são funções diferentes do plano. */
    private FuncaoPlano funcaoDo(Long equipamentoId, String observacoes) {
        return ehDaFrota(equipamentoId, observacoes) ? FuncaoPlano.REVISAO_FROTA : FuncaoPlano.REVISAO_TERCEIROS;
    }

    private void exigirPlano(Revisao entidade, Sessao sessao) {
        sessao.exigirFuncao(funcaoDo(entidade.getEquipamentoId(), entidade.getObservacoes()));
    }
}
