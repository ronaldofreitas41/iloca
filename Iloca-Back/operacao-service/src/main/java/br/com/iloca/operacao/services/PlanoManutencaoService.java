package br.com.iloca.operacao.services;

import br.com.iloca.operacao.clients.CadastrosClient;
import br.com.iloca.operacao.common.manutencao.Manutencao;
import br.com.iloca.operacao.common.plano.PlanoExecucao;
import br.com.iloca.operacao.common.plano.PlanoItem;
import br.com.iloca.operacao.common.plano.PlanoItemRequestDTO;
import br.com.iloca.operacao.common.plano.PlanoItemResponseDTO;
import br.com.iloca.operacao.common.revisao.Revisao;
import br.com.iloca.operacao.repositories.PlanoExecucaoRepository;
import br.com.iloca.operacao.repositories.PlanoItemRepository;
import br.com.iloca.operacao.repositories.RevisaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import br.com.iloca.shared.util.Hoje;
import br.com.iloca.shared.util.Json;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import io.micronaut.http.client.exceptions.HttpClientException;
import io.micronaut.http.context.ServerRequestContext;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/** Plano de manutenção por veículo: itens com intervalo, base na última OS e leitura do Acomp. Revisão. */
@Singleton
public class PlanoManutencaoService extends CrudService<PlanoItem, Long, PlanoItemRequestDTO, PlanoItemResponseDTO> {

    private final PlanoItemRepository itens;
    private final PlanoExecucaoRepository execucoes;
    private final RevisaoRepository revisoes;
    private final Json json;
    private final Auditor auditor;
    private final CadastrosClient cadastros;
    static final int MAX_DIAS_ADIAMENTO = 30;
    private static final Logger LOG = LoggerFactory.getLogger(PlanoManutencaoService.class);

    public PlanoManutencaoService(PlanoItemRepository itens, Auditor auditor, PlanoExecucaoRepository execucoes,
                                  RevisaoRepository revisoes, Json json, CadastrosClient cadastros) {
        super(itens, auditor, "manutencao");
        this.itens = itens;
        this.execucoes = execucoes;
        this.revisoes = revisoes;
        this.json = json;
        this.cadastros = cadastros;
        this.auditor = auditor;
    }

    @Override
    protected PlanoItem nova() {
        return new PlanoItem();
    }

    @Override
    protected void aplicar(PlanoItem e, PlanoItemRequestDTO r) {
        if (r.equipamentoId() != null && e.getId() == null) e.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamentoId"));
        if (r.nome() != null) e.setNome(r.nome().trim());
        // texto vazio limpa o campo
        if (r.intervaloKm() != null) e.setIntervaloKm(numero(r.intervaloKm(), "intervalo em KM"));
        if (r.intervaloHr() != null) e.setIntervaloHr(numero(r.intervaloHr(), "intervalo em horas"));
        if (r.baseKm() != null) e.setBaseKm(numero(r.baseKm(), "KM inicial"));
        if (r.baseHr() != null) e.setBaseHr(numero(r.baseHr(), "horímetro inicial"));
    }

    private static BigDecimal numero(Object valor, String campo) {
        BigDecimal n = Conv.decimal(valor, campo);
        if (n != null && n.signum() < 0) throw ApiException.invalido("O " + campo + " não pode ser negativo.");
        return n;
    }

    @Override
    protected void antesDeCriar(PlanoItem e, PlanoItemRequestDTO r, Sessao sessao) {
        validar(e);
    }

    @Override
    protected void antesDeAtualizar(PlanoItem e, PlanoItemRequestDTO r, Sessao sessao) {
        validar(e);
    }

    private static void validar(PlanoItem e) {
        if (e.getEquipamentoId() == null) throw ApiException.invalido("Informe o veículo.");
        if (e.getNome() == null || e.getNome().isBlank()) throw ApiException.invalido("Informe o nome do item.");
        boolean km = positivo(e.getIntervaloKm());
        boolean hr = positivo(e.getIntervaloHr());
        if (!km && !hr) throw ApiException.invalido("Informe o intervalo em KM ou em horas.");
        if (km && e.getBaseKm() == null) throw ApiException.invalido("Cadastre o KM deste veículo na Frota antes de incluir o item.");
        if (hr && e.getBaseHr() == null) throw ApiException.invalido("Cadastre o horímetro deste veículo na Frota antes de incluir o item.");
    }

    private static boolean positivo(BigDecimal n) {
        return n != null && n.signum() > 0;
    }

    @Override
    protected PlanoItemResponseDTO responder(PlanoItem e) {
        Long tenant = e.getEmpresaId();
        return calcular(e, execucoes.findByEmpresaIdOrderByIdDesc(tenant), revisoes.findByEmpresaIdOrderByIdDesc(tenant), leiturasDaFrota());
    }

    @Override
    protected Long idDe(PlanoItem e) {
        return e.getId();
    }

    @Override
    protected String resumo(PlanoItem e) {
        return "Plano de manutenção - " + e.getNome();
    }

    @Override
    protected void antesDeExcluir(PlanoItem e, Sessao sessao) {
        execucoes.findByEmpresaIdOrderByIdDesc(e.getEmpresaId()).stream().filter(x -> x.getItemId().equals(e.getId()))
                .forEach(x -> execucoes.deleteByIdAndEmpresaId(x.getId(), e.getEmpresaId()));
    }

    /** Itens de um veículo; sem veículo, os de toda a frota (Acomp. Revisão). */
    @Transactional
    public List<PlanoItemResponseDTO> doVeiculo(Sessao s, Long equipamentoId) {
        Long tenant = s.exigir(recurso(), Acao.VER);
        return calculados(tenant).stream().filter(i -> equipamentoId == null || i.equipamentoId().equals(equipamentoId)).toList();
    }

    /** Todos os itens da empresa já calculados (uma leitura de cada tabela). Usado também pelos alertas. */
    List<PlanoItemResponseDTO> calculados(Long tenant) {
        List<PlanoExecucao> feitas = execucoes.findByEmpresaIdOrderByIdDesc(tenant);
        List<Revisao> leituras = revisoes.findByEmpresaIdOrderByIdDesc(tenant);
        Map<Long, CadastrosClient.Leitura> frota = leiturasDaFrota();
        return itens.findByEmpresaIdOrderByIdDesc(tenant).stream()
                .sorted(Comparator.comparing(PlanoItem::getId))
                .map(i -> calcular(i, feitas, leituras, frota)).toList();
    }

    /** KM/horímetro da frota por veículo. Sem o cadastros, o cálculo segue só com o acompanhamento e as OS. */
    Map<Long, CadastrosClient.Leitura> leiturasDaFrota() {
        String token = ServerRequestContext.currentRequest().flatMap(r -> r.getHeaders().getAuthorization()).orElse(null);
        Map<Long, CadastrosClient.Leitura> mapa = new HashMap<>();
        if (token == null) return mapa;
        try {
            cadastros.leituras(token).forEach(l -> mapa.put(l.id(), l));
        } catch (HttpClientException e) {
            LOG.warn("Não foi possível ler o KM/horímetro da frota", e);
        }
        return mapa;
    }

    @Transactional
    public List<PlanoExecucao.Resposta> historico(Sessao s, Long equipamentoId) {
        Long tenant = s.exigir(recurso(), Acao.VER);
        return execucoes.findByEmpresaIdOrderByIdDesc(tenant).stream()
                .filter(x -> x.getEquipamentoId().equals(equipamentoId))
                .sorted(Comparator.comparing(PlanoExecucao::getData).thenComparing(PlanoExecucao::getId).reversed())
                .map(x -> new PlanoExecucao.Resposta(x.getItemId(), x.getNome(), x.getOsId(), x.getOsNum(), x.getData(),
                        x.getKm(), x.getHr(), x.getUsuario()))
                .toList();
    }

    private PlanoItemResponseDTO calcular(PlanoItem i, List<PlanoExecucao> feitas, List<Revisao> leituras,
                                          Map<Long, CadastrosClient.Leitura> frota) {
        BigDecimal km = i.getBaseKm();
        BigDecimal hr = i.getBaseHr();
        LocalDate data = null;
        String os = null;
        for (PlanoExecucao x : feitas.stream().filter(x -> x.getItemId().equals(i.getId()))
                .sorted(Comparator.comparing(PlanoExecucao::getData).thenComparing(PlanoExecucao::getId)).toList()) {
            // base = último e MAIOR lançamento: uma OS com leitura menor (lançada fora de ordem) não recua a base
            km = maior(km, x.getKm());
            hr = maior(hr, x.getHr());
            data = x.getData();
            os = x.getOsNum();
        }
        // leitura atual: a maior entre o cadastro da frota, o Acompanhamento de Revisão do veículo e a própria base
        CadastrosClient.Leitura daFrota = frota.get(i.getEquipamentoId());
        BigDecimal atualKm = daFrota == null ? km : maior(km, daFrota.km());
        BigDecimal atualHr = daFrota == null ? hr : maior(hr, daFrota.hr());
        for (Revisao r : leituras) {
            if (!i.getEquipamentoId().equals(r.getEquipamentoId())) continue;
            if (json.paraObjeto(r.getObservacoes()) instanceof Map<?, ?> m) {
                atualKm = maior(atualKm, m.get("kmAtual"));
                atualHr = maior(atualHr, m.get("hrAtual"));
            }
        }
        BigDecimal faltaKm = falta(km, i.getIntervaloKm(), atualKm);
        BigDecimal faltaHr = falta(hr, i.getIntervaloHr(), atualHr);
        boolean vencido = (faltaKm != null && faltaKm.signum() <= 0) || (faltaHr != null && faltaHr.signum() <= 0);
        // todo item do plano é igual: qualquer um pode ter o aviso adiado
        boolean adiavel = true;
        // adiado: aviso vencido e prazo em curso (no dia do prazo o aviso volta)
        boolean adiado = vencido && i.getAdiadoAte() != null && Hoje.data().isBefore(i.getAdiadoAte());
        return new PlanoItemResponseDTO(i.getId(), i.getEquipamentoId(), i.getNome(), i.getIntervaloKm(), i.getIntervaloHr(),
                i.getBaseKm(), i.getBaseHr(), km, hr, data, os, faltaKm, faltaHr, vencido,
                adiado, adiado ? i.getAdiadoAte() : null, adiado ? i.getAdiadoPor() : null, adiavel);
    }

    /** Adia o aviso de um item vencido por 1 a 30 dias; pode ser renovado depois (ou antes de o prazo acabar). */
    @Transactional
    public PlanoItemResponseDTO adiar(Sessao s, Long id, Object diasBruto) {
        Long tenant = s.exigirAcao(AcoesPermissao.MANUTENCAO_ADIAR_PLANO, "adiar avisos do plano de manutenção");
        s.exigir(recurso(), Acao.VER);
        PlanoItem item = carregar(tenant, id);
        Integer dias = Conv.inteiro(diasBruto, "dias");
        if (dias == null || dias < 1 || dias > MAX_DIAS_ADIAMENTO) {
            throw ApiException.invalido("Informe de 1 a " + MAX_DIAS_ADIAMENTO + " dias para adiar.");
        }
        boolean vencido = calculados(tenant).stream().anyMatch(c -> c.id().equals(id) && c.vencido());
        if (!vencido) throw ApiException.invalido("Este item ainda não venceu: não há aviso para adiar.");
        item.setAdiadoAte(Hoje.data().plusDays(dias));
        item.setAdiadoPor(s.nome());
        item.setAdiadoEm(LocalDateTime.now());
        itens.update(item);
        auditor.registrar(s, "ADIAR", recurso(), id, "Aviso \"" + item.getNome() + "\" adiado por " + dias + " dia(s)");
        return responder(item);
    }

    /** Próxima revisão do veículo pelo plano: o item que vence primeiro, em KM e em horas (null = sem item naquela unidade). */
    public record Proxima(BigDecimal km, BigDecimal hr) {}

    /** Por veículo (só os que têm plano): o menor "base + intervalo" entre os itens. */
    Map<Long, Proxima> proximas(Long tenant) {
        Map<Long, Proxima> mapa = new HashMap<>();
        for (PlanoItemResponseDTO i : calculados(tenant)) {
            if (i.adiado()) continue; // item adiado não puxa a próxima revisão
            Proxima p = new Proxima(soma(i.ultimaKm(), i.intervaloKm()), soma(i.ultimaHr(), i.intervaloHr()));
            mapa.merge(i.equipamentoId(), p, (a, b) -> new Proxima(menor(a.km(), b.km()), menor(a.hr(), b.hr())));
        }
        return mapa;
    }

    private static BigDecimal soma(BigDecimal base, BigDecimal intervalo) {
        return base == null || !positivo(intervalo) ? null : base.add(intervalo);
    }

    private static BigDecimal menor(BigDecimal a, BigDecimal b) {
        if (a == null) return b;
        if (b == null) return a;
        return a.compareTo(b) <= 0 ? a : b;
    }

    private static BigDecimal maior(BigDecimal atual, Object lido) {
        if (lido == null) return atual;
        try {
            BigDecimal n = new BigDecimal(String.valueOf(lido).trim());
            return atual == null || n.compareTo(atual) > 0 ? n : atual;
        } catch (NumberFormatException e) {
            return atual;
        }
    }

    private static BigDecimal falta(BigDecimal base, BigDecimal intervalo, BigDecimal atual) {
        return base == null || !positivo(intervalo) || atual == null ? null : base.add(intervalo).subtract(atual);
    }

    /**
     * Só a OS de Plano de Manutenção (tipo PREVENTIVA) mexe no plano, e só nos itens realizados nela: esses recomeçam
     * a contar da leitura da OS. Corretiva e troca de pneus não contam (e, se a OS deixou de ser de plano, o que ela
     * tinha lançado sai). Roda na transação da OS.
     *
     * planoItens = ids dos itens realizados, marcados na OS. Sem a lista (ex.: só mudou o status), ficam os itens já
     * lançados por esta OS; numa OS nova sem a lista, entram os itens vencidos na leitura da OS.
     */
    void registrarDaOs(Sessao sessao, Manutencao os, Object planoItens) {
        Long tenant = os.getEmpresaId();
        Set<Long> realizados = idsDosItens(planoItens);
        if (realizados == null) {
            realizados = execucoes.findByEmpresaIdOrderByIdDesc(tenant).stream()
                    .filter(x -> x.getOsId().equals(os.getId())).map(PlanoExecucao::getItemId).collect(Collectors.toSet());
            if (realizados.isEmpty() && ehOsDePlano(os)) realizados = vencidosNaLeitura(tenant, os);
        }
        removerDaOs(tenant, os.getId());
        if (!ehOsDePlano(os)) return;
        for (PlanoItem item : itens.findByEmpresaIdOrderByIdDesc(tenant)) {
            if (!String.valueOf(item.getEquipamentoId()).equals(os.getEqId())) continue;
            Long id = item.getId();
            if (!realizados.contains(id)) continue; // item não realizado nesta OS: segue contando
            boolean temKm = positivo(item.getIntervaloKm()) && os.getKm() != null;
            boolean temHr = positivo(item.getIntervaloHr()) && os.getHr() != null;
            if (!temKm && !temHr) {
                continue; // sem leitura para este item (ex.: item em horas e OS só com KM)
            }
            if (item.getAdiadoAte() != null) {
                item.setAdiadoAte(null); // feito: o adiamento acabou
                itens.update(item);
            }
            PlanoExecucao x = new PlanoExecucao();
            x.setEmpresaId(tenant);
            x.setItemId(id);
            x.setEquipamentoId(item.getEquipamentoId());
            x.setNome(item.getNome());
            x.setOsId(os.getId());
            x.setOsNum(os.getOsNum());
            x.setData(os.getEn() != null ? os.getEn() : LocalDate.now());
            x.setKm(os.getKm());
            x.setHr(os.getHr());
            x.setUsuario(sessao.nome());
            execucoes.save(x);
        }
    }

    /** OS de Plano de Manutenção (gravada com o tipo PREVENTIVA). */
    static boolean ehOsDePlano(Manutencao os) {
        return os.getTipo() != null && os.getTipo().toUpperCase().contains("PREVENTIVA");
    }

    /** Lista de ids enviada pela OS; null quando não veio (aí não se mexe na escolha já gravada). */
    private static Set<Long> idsDosItens(Object planoItens) {
        if (!(planoItens instanceof Collection<?> lista)) return null;
        Set<Long> ids = new HashSet<>();
        for (Object o : lista) {
            if (o == null) continue;
            try {
                ids.add(new BigDecimal(String.valueOf(o).trim()).longValueExact());
            } catch (ArithmeticException | NumberFormatException e) {
                throw ApiException.invalido("Item do plano inválido: " + o);
            }
        }
        return ids;
    }

    /** Itens do veículo que já venceram ou vencem com o KM/horímetro informado na OS. */
    private Set<Long> vencidosNaLeitura(Long tenant, Manutencao os) {
        return calculados(tenant).stream()
                .filter(i -> String.valueOf(i.equipamentoId()).equals(os.getEqId()))
                .filter(i -> i.vencido() || alcancou(os.getKm(), i.ultimaKm(), i.intervaloKm()) || alcancou(os.getHr(), i.ultimaHr(), i.intervaloHr()))
                .map(PlanoItemResponseDTO::id).collect(Collectors.toSet());
    }

    private static boolean alcancou(BigDecimal leitura, BigDecimal base, BigDecimal intervalo) {
        return leitura != null && base != null && positivo(intervalo) && leitura.compareTo(base.add(intervalo)) >= 0;
    }

    void removerDaOs(Long tenant, String osId) {
        new ArrayList<>(execucoes.findByEmpresaIdOrderByIdDesc(tenant)).stream().filter(x -> x.getOsId().equals(osId))
                .forEach(x -> execucoes.deleteByIdAndEmpresaId(x.getId(), tenant));
    }
}
