package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.medicao.Medicao;
import br.com.iloca.operacao.kafka.event.MedicaoAprovadaEventDTO;
import br.com.iloca.operacao.kafka.event.MedicaoAprovadaEventDTO.ContaReceberItem;
import br.com.iloca.operacao.kafka.event.MedicaoAprovadaEventDTO.DespesaItem;
import br.com.iloca.operacao.kafka.event.MedicaoRetornadaEventDTO;
import br.com.iloca.operacao.repositories.MedicaoLockRepository;
import br.com.iloca.operacao.repositories.MedicaoRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import br.com.iloca.shared.util.Json;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

/**
 * Parte transacional da aprovação/retorno. Devolve o evento a publicar; quem publica é o
 * MedicaoAcoesService, DEPOIS do commit (evento nunca sai de uma transação que acabou revertida).
 */
@Singleton
public class MedicaoTransacoes {

    private static final String RECURSO = "medicoes";

    private final MedicaoRepository medicoes;
    private final MedicaoLockRepository travadas;
    private final Json json;

    public MedicaoTransacoes(MedicaoRepository medicoes, MedicaoLockRepository travadas, Json json) {
        this.medicoes = medicoes;
        this.travadas = travadas;
        this.json = json;
    }

    @Transactional
    public MedicaoAprovadaEventDTO aprovar(Sessao s, Long id, Object descontoBruto) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        Medicao m = carregar(tenant, id);
        if (!"aguardando".equals(m.getStatus())) throw ApiException.conflito("Apenas medições aguardando podem ser aprovadas.");
        BigDecimal desconto = Optional.ofNullable(Conv.decimal(descontoBruto, "desconto_valor")).orElse(BigDecimal.ZERO).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        BigDecimal valorOriginal = m.getValor();
        if (desconto.compareTo(valorOriginal) > 0) throw ApiException.invalido("O desconto não pode ser maior que o valor da medição.");

        if ("parceiro".equals(m.getPapel())) {
            Medicao principal = m.getMedicaoPrincipalId() == null ? null : medicoes.findByIdAndEmpresaId(m.getMedicaoPrincipalId(), tenant).orElse(null);
            if (principal == null || !"aprovado".equals(principal.getStatus())) {
                throw ApiException.conflito("A medição do parceiro só pode ser aprovada após a aprovação da medição do contratante.");
            }
        }
        if (desconto.signum() > 0) {
            m.setDescontoValor(desconto);
            m.setValorOriginal(valorOriginal);
            m.setValor(valorOriginal.subtract(desconto));
        }
        m.setStatus("aprovado");
        m.setAprovadoEm(LocalDateTime.now());
        m.setAprovadoPor(s.nome());
        medicoes.update(m);

        LocalDate emissao = m.getDataMedicao().toLocalDate();
        LocalDate vencimento = m.getDataVencimento() != null ? m.getDataVencimento() : emissao;
        ContaReceberItem receber = null;
        List<DespesaItem> despesas = new ArrayList<>();
        if ("parceiro".equals(m.getPapel())) {
            for (Grupo g : dividirPorParceiro(m)) {
                despesas.add(new DespesaItem(descricao(m, "Parceiro", g.nome), "Medição de parceiro", g.nome, g.valor, emissao, vencimento, g.placas, "medicao"));
            }
        } else {
            String cliente = firstNonBlank(m.getClienteNome(), m.getParceiro(), "Medição");
            String competencia = (m.getPeriodo() != null && m.getPeriodo().length() >= 7 ? m.getPeriodo() : emissao.toString()).substring(0, 7);
            receber = new ContaReceberItem(cliente, competencia, m.getValor(), descricao(m, "Contratante", cliente), emissao, vencimento);
        }
        if (m.getCorretorValor() != null && m.getCorretorValor().signum() > 0) {
            despesas.add(new DespesaItem(("Comissão corretor %s - medição %s".formatted(firstNonBlank(m.getCorretorNome(), ""), m.getNumero())).trim(),
                    "Comissão corretor", m.getCorretorNome(), m.getCorretorValor(), emissao, vencimento, textoPlacas(m.getPlacas()), "medicao_corretor"));
        }
        return new MedicaoAprovadaEventDTO(tenant, m.getId(), m.getNumero(), receber, despesas);
    }

    /** Medições que precisam ser consultadas no financeiro antes de retornar (a própria e as de parceiro aprovadas). */
    @Transactional
    public List<Long> idsAfetados(Sessao s, Long id) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        Medicao m = carregar(tenant, id);
        if (!"aprovado".equals(m.getStatus())) throw ApiException.conflito("Apenas medições aprovadas podem ser retornadas.");
        List<Long> ids = new ArrayList<>(List.of(id));
        if ("contratante".equals(m.getPapel())) {
            travadas.findByEmpresaIdAndMedicaoPrincipalIdAndPapelAndStatus(tenant, id, "parceiro", "aprovado").forEach(p -> ids.add(p.getId()));
        }
        return ids;
    }

    @Transactional
    public MedicaoRetornadaEventDTO retornar(Sessao s, Long id) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        Medicao m = carregar(tenant, id);
        if (!"aprovado".equals(m.getStatus())) throw ApiException.conflito("Apenas medições aprovadas podem ser retornadas.");
        List<Long> ids = new ArrayList<>();
        if ("contratante".equals(m.getPapel())) {
            for (Medicao p : travadas.findByEmpresaIdAndMedicaoPrincipalIdAndPapelAndStatus(tenant, id, "parceiro", "aprovado")) {
                voltar(p);
                ids.add(p.getId());
            }
        }
        voltar(m);
        ids.add(id);
        return new MedicaoRetornadaEventDTO(tenant, ids, true);
    }

    private void voltar(Medicao m) {
        m.setStatus("aguardando");
        m.setAprovadoEm(null);
        m.setAprovadoPor(null);
        if (m.getValorOriginal() != null) {
            m.setValor(m.getValorOriginal());
            m.setValorOriginal(null);
            m.setDescontoValor(BigDecimal.ZERO);
        }
        medicoes.update(m);
    }

    private Medicao carregar(Long tenant, Long id) {
        return travadas.findByEmpresaIdAndIdForUpdate(tenant, id).orElseThrow(() -> ApiException.naoEncontrado("Medição não encontrada."));
    }

    // ───────── rateio entre parceiros (mesma regra do sistema anterior) ─────────

    private record Grupo(String nome, String placas, BigDecimal valor) {}

    @SuppressWarnings("unchecked")
    private List<Grupo> dividirPorParceiro(Medicao m) {
        Object bruto = json.paraObjeto(m.getPlacas());
        List<Map<String, Object>> itens = new ArrayList<>();
        if (bruto instanceof List<?> l) l.forEach(o -> { if (o instanceof Map<?, ?> mp) itens.add((Map<String, Object>) mp); });
        String padrao = firstNonBlank(m.getParceiro(), "Parceiro");
        Map<String, List<Map<String, Object>>> porNome = new LinkedHashMap<>();
        Map<String, BigDecimal> subtotais = new LinkedHashMap<>();
        for (Map<String, Object> item : itens) {
            String nome = firstNonBlank(Objects.toString(item.get("parceiro"), ""), padrao);
            porNome.computeIfAbsent(nome, k -> new ArrayList<>()).add(item);
            BigDecimal sub = Optional.ofNullable(Conv.decimal(item.get("valor_calculado"), "valor_calculado")).orElse(BigDecimal.ZERO);
            subtotais.merge(nome, sub, BigDecimal::add);
        }
        BigDecimal total = m.getValor();
        if (porNome.size() <= 1) {
            String nome = porNome.isEmpty() ? padrao : porNome.keySet().iterator().next();
            return List.of(new Grupo(nome, textoPlacas(m.getPlacas()), total));
        }
        BigDecimal soma = subtotais.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal restante = total.setScale(2, RoundingMode.HALF_UP);
        List<Grupo> grupos = new ArrayList<>();
        int i = 0;
        for (var e : porNome.entrySet()) {
            BigDecimal valor = (++i == porNome.size()) ? restante
                    : (soma.signum() > 0 ? total.multiply(subtotais.get(e.getKey())).divide(soma, 2, RoundingMode.HALF_UP)
                    : total.divide(BigDecimal.valueOf(porNome.size()), 2, RoundingMode.HALF_UP));
            restante = restante.subtract(valor);
            grupos.add(new Grupo(e.getKey(), placasDe(e.getValue()), valor));
        }
        return grupos;
    }

    @SuppressWarnings("unchecked")
    private String textoPlacas(String placasJson) {
        Object bruto = json.paraObjeto(placasJson);
        List<Map<String, Object>> itens = new ArrayList<>();
        if (bruto instanceof List<?> l) l.forEach(o -> { if (o instanceof Map<?, ?> mp) itens.add((Map<String, Object>) mp); });
        return placasDe(itens);
    }

    private static String placasDe(List<Map<String, Object>> itens) {
        String t = String.join(", ", itens.stream().map(i -> Objects.toString(i.get("placa"), "")).filter(x -> !x.isBlank()).toList());
        return t.isEmpty() ? null : t.substring(0, Math.min(t.length(), 45));
    }

    private static String descricao(Medicao m, String papel, String nome) {
        String d = "Medição %s (%s) - %s".formatted(m.getNumero(), papel, nome);
        return d.substring(0, Math.min(255, d.length()));
    }

    private static String firstNonBlank(String... valores) {
        for (String v : valores) if (v != null && !v.isBlank()) return v.trim();
        return "";
    }
}
