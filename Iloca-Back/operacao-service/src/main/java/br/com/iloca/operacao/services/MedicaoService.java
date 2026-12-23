package br.com.iloca.operacao.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.operacao.common.medicao.Medicao;
import br.com.iloca.operacao.common.medicao.MedicaoRequestDTO;
import br.com.iloca.operacao.common.medicao.MedicaoResponseDTO;
import br.com.iloca.operacao.common.venda.Venda;
import br.com.iloca.operacao.services.MedicaoCalculo.Placas;
import br.com.iloca.operacao.repositories.MedicaoRepository;
import br.com.iloca.operacao.repositories.VendaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.security.Acao;
import io.micronaut.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

import static br.com.iloca.operacao.services.MedicaoCalculo.*;

@Singleton
public class MedicaoService extends CrudService<Medicao, Long, MedicaoRequestDTO, MedicaoResponseDTO> {

    private final Json json;
    private final SequenciaService sequencias;

    private final VendaRepository vendas;

    private final MedicaoRepository repository;
    private final Auditor auditor;

    public MedicaoService(MedicaoRepository repository, Auditor auditor, Json json, SequenciaService sequencias,
                          VendaRepository vendas) {
        super(repository, auditor, "medicoes");
        this.repository = repository;
        this.auditor = auditor;
        this.json = json;
        this.sequencias = sequencias;
        this.vendas = vendas;
    }

    @Override
    protected Medicao nova() {
        return new Medicao();
    }

    @Override
    protected void aplicar(Medicao entidade, MedicaoRequestDTO r) {
        if (r.contratoId() != null) entidade.setContratoId(Conv.longo(r.contratoId(), "contrato_id"));
        if (r.modalidade() != null) entidade.setModalidade(r.modalidade());
        if (r.papel() != null) entidade.setPapel(r.papel());
        if (r.medicaoPrincipalId() != null) entidade.setMedicaoPrincipalId(Conv.longo(r.medicaoPrincipalId(), "medicao_principal_id"));
        if (r.dataVencimento() != null) entidade.setDataVencimento(Conv.data(r.dataVencimento(), "data_vencimento"));
        if (r.descontoPercentual() != null) entidade.setDescontoPercentual(Conv.decimal(r.descontoPercentual(), "desconto_percentual"));
        if (r.descontoValor() != null) entidade.setDescontoValor(Conv.decimal(r.descontoValor(), "desconto_valor"));
        if (r.corretorNome() != null) entidade.setCorretorNome(r.corretorNome());
        if (r.corretorValor() != null) entidade.setCorretorValor(Conv.decimal(r.corretorValor(), "corretor_valor"));
        if (r.valorExcedente() != null) entidade.setValorExcedente(Conv.decimal(r.valorExcedente(), "valor_excedente"));
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.placas() != null) entidade.setPlacas(json.paraTexto(r.placas()));
        if (r.tipoCobranca() != null) entidade.setTipoCobranca(r.tipoCobranca());
        if (r.diasMes() != null) entidade.setDiasMes(Conv.inteiro(r.diasMes(), "dias_mes"));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.terceiro() != null) entidade.setTerceiro(Conv.bool(r.terceiro()));
        if (r.valorTerceiro() != null) entidade.setValorTerceiro(Conv.decimal(r.valorTerceiro(), "valor_terceiro"));
        if (r.horasExtras() != null) entidade.setHorasExtras(Conv.decimal(r.horasExtras(), "horas_extras"));
        if (r.dataMedicao() != null) entidade.setDataMedicao(Conv.dataHora(r.dataMedicao(), "data_medicao"));
        if (r.parceiro() != null) entidade.setParceiro(r.parceiro());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.periodo() != null) entidade.setPeriodo(r.periodo());
        if (r.valorHoraExtra() != null) entidade.setValorHoraExtra(Conv.decimal(r.valorHoraExtra(), "valor_hora_extra"));
        if (r.contaRecebimentoId() != null) entidade.setContaRecebimentoId(Conv.longo(r.contaRecebimentoId(), "conta_recebimento_id"));
        if (r.obsInternas() != null) entidade.setObsInternas(r.obsInternas());
        if (r.clienteId() != null) entidade.setClienteId(r.clienteId());
        if (r.empresaEmitenteId() != null) entidade.setEmpresaEmitenteId(Conv.longo(r.empresaEmitenteId(), "empresa_emitente_id"));
        if (r.vendas() != null) entidade.setVendas(json.paraTexto(r.vendas()));
        if (r.obra() != null) entidade.setObra(r.obra());
        if (r.clienteNome() != null) entidade.setClienteNome(r.clienteNome());
    }

    @Override
    protected MedicaoResponseDTO responder(Medicao entidade) {
        return new MedicaoResponseDTO(entidade.getId(),
                entidade.getContratoId(),
                entidade.getModalidade(),
                entidade.getPapel(),
                entidade.getMedicaoPrincipalId(),
                entidade.getDataVencimento(),
                entidade.getDescontoPercentual(),
                entidade.getDescontoValor(),
                entidade.getValorOriginal(),
                entidade.getCorretorNome(),
                entidade.getCorretorValor(),
                entidade.getValorExcedente(),
                entidade.getAprovadoEm(),
                entidade.getAprovadoPor(),
                entidade.getNumero(),
                json.paraObjeto(entidade.getPlacas()),
                entidade.getTipoCobranca(),
                entidade.getDiasMes(),
                entidade.getValor(),
                entidade.getTerceiro(),
                entidade.getValorTerceiro(),
                entidade.getHorasExtras(),
                entidade.getDataMedicao(),
                entidade.getParceiro(),
                entidade.getObservacoes(),
                entidade.getStatus(),
                entidade.getPeriodo(),
                entidade.getValorHoraExtra(),
                entidade.getContaRecebimentoId(),
                entidade.getObsInternas(),
                entidade.getClienteId(),
                entidade.getEmpresaEmitenteId(),
                json.paraObjeto(entidade.getVendas()),
                entidade.getObra(),
                entidade.getClienteNome());
    }

    @Override
    protected Long idDe(Medicao entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Medicao entidade) {
        return "Medicao " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(Medicao entidade, MedicaoRequestDTO r, Sessao sessao) {
        if (entidade.getPlacas() == null) throw ApiException.invalido("Informe o campo placas.");
        if (entidade.getTipoCobranca() == null || entidade.getTipoCobranca().isBlank()) throw ApiException.invalido("Informe o campo tipo_cobranca.");
        if (entidade.getValor() == null) throw ApiException.invalido("Informe o campo valor.");
        if (entidade.getTerceiro() == null) throw ApiException.invalido("Informe o campo terceiro.");
        if (entidade.getDataMedicao() == null) throw ApiException.invalido("Informe o campo data_medicao.");
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "MED"));
        }
        faturarVendas(entidade, "faturada", true);
    }

    @Override
    protected void antesDeAtualizar(Medicao entidade, MedicaoRequestDTO r, Sessao sessao) {
        exigirPlano(sessao, entidade.getModalidade(), entidade.getPapel(), entidade.getTerceiro());
        faturarVendas(entidade, "faturada", true);
    }

    /**
     * Só se exclui medição aguardando. Excluir a do contratante leva as de parceiro junto; as vendas/avarias que
     * elas haviam faturado voltam para "pendente".
     */
    @Override
    protected void antesDeExcluir(Medicao entidade, Sessao sessao) {
        List<Medicao> grupo = new ArrayList<>(List.of(entidade));
        if (!"parceiro".equals(entidade.getPapel())) grupo.addAll(parceirosDe(entidade));
        exigirAguardando(grupo, "Só é possível excluir medições com status Aguardando aprovação.");
        for (Medicao m : grupo) {
            faturarVendas(m, "pendente", false);
            if (m != entidade) repository.deleteByIdAndEmpresaId(m.getId(), m.getEmpresaId());
        }
    }

    // ---------- lançamento pela tela: o servidor calcula os valores ----------

    /**
     * Frota própria e parceria são funções diferentes do plano. Só o lançamento e a edição são barrados: as medições
     * de parceria já existentes continuam visíveis e podem ser aprovadas, para não travar o financeiro.
     */
    private static void exigirPlano(Sessao sessao, String modalidade, String papel, Boolean terceiro) {
        boolean parceria = "parceria".equals(modalidade) || "parceiro".equals(papel) || Boolean.TRUE.equals(terceiro);
        sessao.exigirFuncao(parceria ? FuncaoPlano.MEDICOES_PARCEIROS : FuncaoPlano.MEDICOES_FROTA);
    }

    /** A tela envia as placas sem o valor total; integrações antigas enviam o valor pronto. */
    private static boolean aCalcular(MedicaoRequestDTO r) {
        return r.valor() == null && r.modalidade() != null && r.placas() instanceof List<?>;
    }

    @Override
    @Transactional
    public MedicaoResponseDTO criar(Sessao sessao, MedicaoRequestDTO r) {
        exigirPlano(sessao, r.modalidade(), r.papel(), Conv.bool(r.terceiro()));
        if (!aCalcular(r)) return super.criar(sessao, r);
        Long tenant = sessao.exigir("medicoes", Acao.CRIAR);
        Preparado preparado = preparar(tenant, r, Set.of());

        Medicao principal = preparado.contratante;
        principal.setNumero(sequencias.proximo(tenant, "MED"));
        principal = repository.save(principal);
        int i = 0;
        for (Parceiro p : preparado.parceiros) {
            i++;
            p.medicao.setNumero(principal.getNumero() + (preparado.parceiros.size() == 1 ? "-P" : "-P" + i));
            p.medicao.setMedicaoPrincipalId(principal.getId());
            faturarVendas(repository.save(p.medicao), "faturada", true);
        }
        faturarVendas(principal, "faturada", true);
        auditor.registrar(sessao, "CRIAR", "medicoes", principal.getId(),
                "Medição " + principal.getNumero() + " (aguardando)" + (i > 0 ? " com " + i + " parceiro(s)" : ""));
        return responder(principal);
    }

    @Override
    @Transactional
    public MedicaoResponseDTO atualizar(Sessao sessao, Long id, MedicaoRequestDTO r) {
        exigirPlano(sessao, r.modalidade(), r.papel(), Conv.bool(r.terceiro()));
        if (!aCalcular(r)) return super.atualizar(sessao, id, r);
        Long tenant = sessao.exigir("medicoes", Acao.EDITAR);
        Medicao alvo = carregar(tenant, id);
        Medicao principal = "parceiro".equals(alvo.getPapel()) && alvo.getMedicaoPrincipalId() != null
                ? carregar(tenant, alvo.getMedicaoPrincipalId()) : alvo;
        List<Medicao> parceiros = parceirosDe(principal);
        List<Medicao> grupo = new ArrayList<>(parceiros);
        grupo.add(principal);
        exigirAguardando(grupo, "Medição aprovada não pode ser editada. Retorne-a para aguardando em Contas a Receber.");

        // libera as vendas do grupo antes de recalcular: as que continuarem voltam a ser faturadas
        grupo.forEach(m -> faturarVendas(m, "pendente", false));
        Preparado preparado = preparar(tenant, r, grupo.stream().map(Medicao::getId).collect(Collectors.toSet()));

        copiar(preparado.contratante, principal);
        principal = repository.update(principal);
        faturarVendas(principal, "faturada", true);

        Set<Long> mantidos = new HashSet<>();
        Set<String> numeros = parceiros.stream().map(Medicao::getNumero).collect(Collectors.toSet());
        for (int i = 0; i < preparado.parceiros.size(); i++) {
            Parceiro p = preparado.parceiros.get(i);
            // reaproveita a medição do parceiro pelo id; sem id, a de mesma posição ainda não usada
            Medicao existente = null;
            if (p.id != null) {
                existente = parceiros.stream().filter(m -> m.getId().equals(p.id)).findFirst().orElse(null);
            } else if (i < parceiros.size() && !mantidos.contains(parceiros.get(i).getId())) {
                existente = parceiros.get(i);
            }
            Medicao salva;
            if (existente != null) {
                mantidos.add(existente.getId());
                copiar(p.medicao, existente);
                salva = repository.update(existente);
            } else {
                int sufixo = i + 1;
                String numero = principal.getNumero() + (preparado.parceiros.size() == 1 ? "-P" : "-P" + sufixo);
                while (!numeros.add(numero)) numero = principal.getNumero() + "-P" + (++sufixo);
                p.medicao.setNumero(numero);
                p.medicao.setMedicaoPrincipalId(principal.getId());
                salva = repository.save(p.medicao);
            }
            faturarVendas(salva, "faturada", true);
        }
        for (Medicao antiga : parceiros) {
            if (!mantidos.contains(antiga.getId())) repository.deleteByIdAndEmpresaId(antiga.getId(), tenant);
        }
        auditor.registrar(sessao, "EDITAR", "medicoes", principal.getId(),
                "Medição " + principal.getNumero() + " editada (valor " + principal.getValor() + ")");
        return responder(principal);
    }

    private record Parceiro(Long id, Medicao medicao) {}

    private record Preparado(Medicao contratante, List<Parceiro> parceiros) {}

    /** Valida o lançamento e monta a medição do contratante e a de cada parceiro. */
    private Preparado preparar(Long tenant, MedicaoRequestDTO r, Set<Long> ignorar) {
        String modalidade = r.modalidade();
        if (!"frota".equals(modalidade) && !"parceria".equals(modalidade)) {
            throw ApiException.invalido("Informe se a medição é com parceria ou com frota cadastrada.");
        }
        String tipo = texto(r.tipoCobranca());
        if (!List.of(HORA, MENSAL, MISTO).contains(tipo)) {
            throw ApiException.invalido("Informe o tipo de lançamento: por hora ou mensal.");
        }
        boolean parceria = "parceria".equals(modalidade);
        if (parceria && MISTO.equals(tipo)) {
            throw ApiException.invalido("Medição com parceiro aceita apenas um tipo de contrato (hora ou mensal).");
        }
        List<Map<String, Object>> entrada = objetos(r.placas(), "Uma ou mais placas estão inválidas.");
        if (entrada.isEmpty()) throw ApiException.invalido("Adicione ao menos uma placa.");
        entrada.forEach(p -> p.put("placa", normalizarPlaca(p.get("placa"))));

        LocalDateTime data = Optional.ofNullable(Conv.dataHora(r.dataMedicao(), "data_medicao")).orElse(LocalDate.now().atStartOfDay());
        String periodo = texto(r.periodo()).isEmpty() ? data.toLocalDate().toString().substring(0, 7) : texto(r.periodo());
        boolean algumaMensal = MENSAL.equals(tipo) || entrada.stream().anyMatch(p -> MENSAL.equals(p.get("tipo_cobranca")));
        Integer diasMes = null;
        if (algumaMensal) {
            diasMes = Conv.inteiro(r.diasMes(), "dias_mes");
            if (diasMes == null || diasMes == 0) diasMes = diasDoPeriodo(periodo);
            if (diasMes == null || diasMes < 28 || diasMes > 31) throw ApiException.invalido("Informe os dias do mês (30 ou 31).");
        }
        BigDecimal excedente = dinheiro(numero(r.valorExcedente(), "valor_excedente"));
        if (excedente.signum() < 0) throw ApiException.invalido("O excedente não pode ser negativo.");

        Set<String> vendasUsadas = vendasDeOutras(tenant, ignorar);
        List<Map<String, Object>> vendasContratante = carregarVendas(tenant, r.vendas(), vendasUsadas);
        Placas placas = calcular(entrada, tipo, diasMes);

        Medicao base = new Medicao();
        base.setEmpresaId(tenant);
        base.setModalidade(modalidade);
        base.setPapel("contratante");
        base.setStatus("aguardando");
        base.setContratoId(Conv.longo(r.contratoId(), "contrato_id"));
        base.setEmpresaEmitenteId(Conv.longo(r.empresaEmitenteId(), "empresa_emitente_id"));
        base.setClienteId(r.clienteId());
        base.setClienteNome(limitar(r.clienteNome(), 255));
        base.setObra(limitar(r.obra(), 150));
        base.setTipoCobranca(tipo);
        base.setDiasMes(diasMes);
        base.setPlacas(json.paraTexto(placas.itens()));
        base.setVendas(json.paraTexto(vendasContratante));
        base.setValorExcedente(excedente);
        base.setValor(total(placas.total(), excedente, BigDecimal.ZERO, vendasContratante));
        base.setDescontoPercentual(BigDecimal.ZERO);
        base.setDescontoValor(BigDecimal.ZERO);
        base.setTerceiro(parceria);
        base.setValorTerceiro(BigDecimal.ZERO);
        base.setHorasExtras(BigDecimal.ZERO);
        base.setDataMedicao(data);
        base.setDataVencimento(Conv.data(r.dataVencimento(), "data_vencimento"));
        base.setPeriodo(limitar(periodo, 45));
        base.setObservacoes(r.observacoes());
        base.setObsInternas(limitar(r.obsInternas(), 100));
        base.setCorretorNome(limitar(r.corretorNome(), 150));
        base.setCorretorValor(dinheiro(numero(r.corretorValor(), "corretor_valor").max(BigDecimal.ZERO)));

        if (!parceria) return new Preparado(base, List.of());

        List<Map<String, Object>> informados = objetos(r.parceirosMedicao(), "A lista de parceiros é inválida.");
        if (informados.isEmpty()) throw ApiException.invalido("Informe o parceiro da medição.");
        List<Parceiro> parceiros = new ArrayList<>();
        Set<String> nomes = new LinkedHashSet<>();
        BigDecimal totalParceiros = BigDecimal.ZERO;
        for (Map<String, Object> dados : informados) {
            Medicao m = parceiro(tenant, base, dados, entrada, tipo, diasMes, vendasUsadas);
            nomes.add(m.getParceiro());
            totalParceiros = totalParceiros.add(m.getValor());
            parceiros.add(new Parceiro(Conv.longo(dados.get("id"), "id do parceiro"), m));
        }
        base.setParceiro(limitar(String.join(", ", nomes), 255));
        base.setValorTerceiro(dinheiro(totalParceiros));
        return new Preparado(base, parceiros);
    }

    /** Medição de um parceiro: placas da medição com valores e quantidades próprios dele. */
    private Medicao parceiro(Long tenant, Medicao base, Map<String, Object> dados, List<Map<String, Object>> entrada,
                             String tipo, Integer diasMes, Set<String> vendasUsadas) {
        String padrao = texto(dados.get("parceiro"));
        BigDecimal desconto = numero(dados.get("desconto_percentual"), "desconto_percentual");
        if (desconto.signum() < 0 || desconto.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw ApiException.invalido("O desconto deve estar entre 0% e 100%.");
        }
        Set<String> nomes = new LinkedHashSet<>();
        Set<String> vistas = new HashSet<>();
        List<Map<String, Object>> itens = new ArrayList<>();
        for (Map<String, Object> informada : objetos(dados.get("placas"), "As placas do parceiro são inválidas.")) {
            String placa = normalizarPlaca(informada.get("placa"));
            Map<String, Object> origem = entrada.stream().filter(p -> placa.equals(p.get("placa"))).findFirst()
                    .orElseThrow(() -> ApiException.invalido("A placa " + placa + " não está na medição."));
            if (!vistas.add(placa)) throw ApiException.invalido("Placa repetida na medição do parceiro.");
            String nome = texto(informada.get("parceiro")).isEmpty() ? padrao : texto(informada.get("parceiro"));
            if (nome.isEmpty()) throw ApiException.invalido("Informe o parceiro da placa " + placa + ".");
            BigDecimal valor = Conv.decimal(informada.get("valor_parceiro"), "valor_parceiro");
            if (valor == null || valor.signum() < 0) {
                throw ApiException.invalido("Informe o valor do parceiro " + nome + " para a placa " + placa + ".");
            }
            nomes.add(limitar(nome, 150));

            boolean mensal = MENSAL.equals(tipo);
            String quantidade = mensal ? "dias_trabalhados" : "horas_trabalhadas";
            Map<String, Object> item = new LinkedHashMap<>(origem);
            item.remove("horas_contratadas");
            item.put("valor", valor);
            item.put("parceiro", nome);
            Object propria = informada.get("quantidade_parceiro");
            item.put(quantidade, texto(propria).isEmpty() ? origem.get(quantidade) : propria);
            item.put("horas_contratadas", informada.get("horas_contratadas_parceiro"));
            itens.add(item);
        }
        if (itens.isEmpty()) throw ApiException.invalido("Marque ao menos uma placa para o parceiro.");

        Placas placas = calcular(itens, tipo, diasMes);
        List<Map<String, Object>> vendasDele = carregarVendas(tenant, dados.get("vendas"), vendasUsadas);
        BigDecimal excedente = dinheiro(numero(dados.get("valor_excedente"), "valor_excedente"));
        if (excedente.signum() < 0) throw ApiException.invalido("O excedente não pode ser negativo.");

        Medicao m = new Medicao();
        m.setEmpresaId(tenant);
        copiar(base, m);
        m.setPapel("parceiro");
        m.setParceiro(limitar(String.join(", ", nomes), 255));
        m.setPlacas(json.paraTexto(placas.itens()));
        m.setVendas(json.paraTexto(vendasDele));
        m.setValorExcedente(excedente);
        m.setDescontoPercentual(desconto);
        m.setValor(total(placas.total(), excedente, desconto, vendasDele));
        m.setValorTerceiro(BigDecimal.ZERO);
        m.setDataVencimento(Conv.data(dados.get("data_vencimento"), "data_vencimento do parceiro"));
        if (!texto(dados.get("observacoes")).isEmpty()) m.setObservacoes(texto(dados.get("observacoes")));
        m.setCorretorNome(limitar(texto(dados.get("corretor_nome")), 150));
        m.setCorretorValor(dinheiro(numero(dados.get("corretor_valor"), "corretor_valor").max(BigDecimal.ZERO)));
        return m;
    }

    /** Copia os dados calculados; identificação, número, vínculo e aprovação de `destino` não mudam. */
    private static void copiar(Medicao origem, Medicao destino) {
        destino.setModalidade(origem.getModalidade());
        destino.setPapel(origem.getPapel());
        destino.setStatus("aguardando");
        destino.setContratoId(origem.getContratoId());
        destino.setEmpresaEmitenteId(origem.getEmpresaEmitenteId());
        destino.setClienteId(origem.getClienteId());
        destino.setClienteNome(origem.getClienteNome());
        destino.setObra(origem.getObra());
        destino.setTipoCobranca(origem.getTipoCobranca());
        destino.setDiasMes(origem.getDiasMes());
        destino.setPlacas(origem.getPlacas());
        destino.setVendas(origem.getVendas());
        destino.setValorExcedente(origem.getValorExcedente());
        destino.setValor(origem.getValor());
        destino.setDescontoPercentual(origem.getDescontoPercentual());
        destino.setDescontoValor(origem.getDescontoValor());
        destino.setTerceiro(origem.getTerceiro());
        destino.setValorTerceiro(origem.getValorTerceiro());
        destino.setHorasExtras(origem.getHorasExtras());
        destino.setDataMedicao(origem.getDataMedicao());
        destino.setDataVencimento(origem.getDataVencimento());
        destino.setPeriodo(origem.getPeriodo());
        destino.setParceiro(origem.getParceiro());
        destino.setObservacoes(origem.getObservacoes());
        destino.setObsInternas(origem.getObsInternas());
        destino.setCorretorNome(origem.getCorretorNome());
        destino.setCorretorValor(origem.getCorretorValor());
    }

    private List<Medicao> parceirosDe(Medicao principal) {
        return repository.findByEmpresaIdOrderByIdDesc(principal.getEmpresaId()).stream()
                .filter(m -> "parceiro".equals(m.getPapel()) && principal.getId().equals(m.getMedicaoPrincipalId()))
                .sorted(Comparator.comparing(Medicao::getId))
                .toList();
    }

    private static void exigirAguardando(List<Medicao> grupo, String mensagem) {
        if (grupo.stream().anyMatch(m -> !"aguardando".equals(m.getStatus()))) throw ApiException.conflito(mensagem);
    }

    /** Vendas já presas a outras medições. */
    private Set<String> vendasDeOutras(Long tenant, Set<Long> ignorar) {
        Set<String> usadas = new HashSet<>();
        for (Medicao m : repository.findByEmpresaIdOrderByIdDesc(tenant)) {
            if (ignorar.contains(m.getId()) || "cancelado".equals(m.getStatus())) continue;
            if (json.paraObjeto(m.getVendas()) instanceof List<?> itens) {
                for (Object item : itens) {
                    if (item instanceof Map<?, ?> mapa && mapa.get("id") != null) usadas.add(String.valueOf(mapa.get("id")));
                }
            }
        }
        return usadas;
    }

    /** Confere as vendas escolhidas e guarda um retrato delas na medição; cada venda entra em uma medição só. */
    private List<Map<String, Object>> carregarVendas(Long tenant, Object escolhidas, Set<String> usadas) {
        List<Map<String, Object>> saida = new ArrayList<>();
        for (Map<String, Object> item : objetos(escolhidas, "A lista de vendas selecionadas é inválida.")) {
            Venda v = vendas.findByIdAndEmpresaId(texto(item.get("id")), tenant)
                    .filter(x -> Boolean.TRUE.equals(x.getEmMedicao()) && !"cancelado".equals(x.getStatus()))
                    .orElseThrow(() -> ApiException.invalido("Uma ou mais vendas não estão disponíveis para medição."));
            if (!usadas.add(v.getId())) throw ApiException.invalido("A venda " + v.getNumero() + " já está vinculada a outra medição.");
            Map<String, Object> retrato = new LinkedHashMap<>();
            retrato.put("id", v.getId());
            retrato.put("numero", v.getNumero());
            retrato.put("cliente", v.getCliente());
            retrato.put("total", v.getTotal());
            retrato.put("sinal_medicao", v.getSinalMedicao());
            retrato.put("placa_medicao", v.getPlacaMedicao());
            saida.add(retrato);
        }
        return saida;
    }

    /**
     * Venda/avaria "em medição" não tem status manual: é o sistema quem dá baixa (faturada)
     * quando a venda é puxada para a medição, e quem reabre ao excluir a medição.
     */
    private void faturarVendas(Medicao medicao, String status, boolean faturada) {
        Object lista = json.paraObjeto(medicao.getVendas());
        if (!(lista instanceof java.util.List<?> itens)) return;
        for (Object item : itens) {
            if (!(item instanceof java.util.Map<?, ?> mapa) || mapa.get("id") == null) continue;
            vendas.findByIdAndEmpresaId(String.valueOf(mapa.get("id")), medicao.getEmpresaId()).ifPresent(v -> {
                if (!Boolean.TRUE.equals(v.getEmMedicao()) || "cancelado".equals(v.getStatus())) return;
                v.setStatus(status);
                v.setFaturada(faturada);
                vendas.update(v);
            });
        }
    }
}
