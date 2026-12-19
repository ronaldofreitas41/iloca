package br.com.iloca.cadastros.services;

import io.micronaut.serde.annotation.Serdeable;
import java.math.BigDecimal;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import io.micronaut.transaction.annotation.Transactional;
import java.util.List;
import br.com.iloca.cadastros.kafka.FinanciamentoGeradoEventDTO;
import br.com.iloca.cadastros.kafka.FinanciamentoProducer;
import br.com.iloca.cadastros.common.equipamento.Equipamento;
import br.com.iloca.cadastros.common.equipamento.EquipamentoRequestDTO;
import br.com.iloca.cadastros.common.equipamento.EquipamentoResponseDTO;
import br.com.iloca.cadastros.repositories.EquipamentoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class EquipamentoService extends CrudService<Equipamento, Long, EquipamentoRequestDTO, EquipamentoResponseDTO> {


    @Serdeable
    public record Leitura(Long id, BigDecimal km, BigDecimal hr) {}

    /** Só as leituras: quem vê manutenção ou o acompanhamento não precisa ter acesso à frota. */
    @Transactional
    public List<Leitura> leituras(Sessao s) {
        Long tenant = s.pode("acomp_revisao", Acao.VER) ? s.tenant() : s.exigir("manutencao", Acao.VER);
        return repository.findByEmpresaIdOrderByIdDesc(tenant).stream()
                .map(e -> new Leitura(e.getId(), e.getKmAtual(), e.getHorimetro())).toList();
    }

    private final EquipamentoRepository repository;
    private final FinanciamentoProducer producer;
    private final SequenciaService sequencias;

    public EquipamentoService(EquipamentoRepository repository, Auditor auditor, FinanciamentoProducer producer, SequenciaService sequencias) {
        this.sequencias = sequencias;
        super(repository, auditor, "frota");
        this.repository = repository;
        this.producer = producer;
    }

    private static String identificacao(Equipamento e) {
        for (String v : new String[] {e.getPlaca(), e.getSerie(), e.getFrota()}) {
            if (v != null && !v.isBlank()) return v;
        }
        return "veículo " + e.getId();
    }

    private static void exigir(Object valor, String campo) {
        if (valor == null || String.valueOf(valor).isBlank()) throw ApiException.invalido("Informe o campo " + campo + ".");
    }

    /** "abc-1d23" e "ABC1D23" são a mesma identificação. */
    private static String chave(String valor) {
        return valor == null ? "" : valor.replaceAll("[^A-Za-z0-9À-ÿ]", "").toUpperCase();
    }

    /**
     * Placa/identificação, série e nº da frota não se repetem na empresa. Na edição só confere o que mudou,
     * para um cadastro antigo repetido ainda poder ser corrigido.
     */
    private void recusarRepetido(Long tenant, Equipamento atual, EquipamentoRequestDTO r) {
        List<Equipamento> outros = repository.findByEmpresaIdOrderById(tenant).stream()
                .filter(o -> atual == null || !o.getId().equals(atual.getId())).toList();
        conferir(outros, r.placa(), atual == null ? null : atual.getPlaca(), Equipamento::getPlaca, "a placa/identificação");
        conferir(outros, r.serie(), atual == null ? null : atual.getSerie(), Equipamento::getSerie, "a série");
        conferir(outros, r.frota(), atual == null ? null : atual.getFrota(), Equipamento::getFrota, "o nº da frota");
    }

    private static void conferir(List<Equipamento> outros, String novo, String antigo,
                                 java.util.function.Function<Equipamento, String> campo, String nome) {
        String c = chave(novo);
        if (c.isEmpty() || c.equals(chave(antigo))) return;
        if (outros.stream().anyMatch(o -> c.equals(chave(campo.apply(o))))) {
            throw ApiException.invalido("Já existe um veículo com " + nome + " " + novo.trim() + ".");
        }
    }

    /** Alterar datas de vencimento (tacógrafo, INMETRO, ANTT, outros) exige "frota:vencimentos"; só compara o dia. */
    private static void exigirVencimentos(Sessao s, Equipamento atual, EquipamentoRequestDTO r) {
        boolean mudou = mudou(r.inmetroVenc() == null ? null : Conv.data(r.inmetroVenc(), "inmetro_venc"), atual == null ? null : atual.getInmetroVenc())
                || mudou(r.outrosVenc() == null ? null : Conv.data(r.outrosVenc(), "outros_venc"), atual == null ? null : atual.getOutrosVenc())
                || mudou(dia(r.vencimentoLicencaAntt(), "vencimento_licenca_antt"), atual == null || atual.getVencimentoLicencaAntt() == null ? null : atual.getVencimentoLicencaAntt().toLocalDate())
                || mudou(dia(r.cronotacografoVenc(), "cronotacografo_venc"), atual == null || atual.getCronotacografoVenc() == null ? null : atual.getCronotacografoVenc().toLocalDate());
        if (mudou) s.exigirAcao(AcoesPermissao.FROTA_VENCIMENTOS, "alterar datas de vencimento do veículo");
    }

    private static java.time.LocalDate dia(Object valor, String campo) {
        var data = valor == null ? null : Conv.dataHora(valor, campo);
        return data == null ? null : data.toLocalDate();
    }

    /** Só conta como alteração quando veio uma data e ela é diferente da gravada. */
    private static boolean mudou(java.time.LocalDate novo, java.time.LocalDate antigo) {
        return novo != null && !novo.equals(antigo);
    }

    @Override
    protected Equipamento nova() {
        return new Equipamento();
    }

    /** Salva e, no financiamento, pede ao financeiro o lançamento das parcelas no Contas a Pagar. */
    @Override
    @Transactional
    public EquipamentoResponseDTO criar(Sessao s, EquipamentoRequestDTO r) {
        var parcelas = Parcelas.ler(r.situacaoFinanceira(), r.modalidadeFinanciamento(), r.tipoParcela(), r.parcelas(), true, Parcelas.MODALIDADES_VEICULO);
        recusarRepetido(s.exigir("frota", Acao.CRIAR), null, r);
        exigirVencimentos(s, null, r);
        EquipamentoResponseDTO salvo = super.criar(s, r);
        if (parcelas.isEmpty()) return salvo;
        gerarParcelas(s, salvo.id(), parcelas);
        return buscar(s, salvo.id());
    }

    @Override
    @Transactional
    public EquipamentoResponseDTO atualizar(Sessao s, Long id, EquipamentoRequestDTO r) {
        var parcelas = Parcelas.ler(r.situacaoFinanceira(), r.modalidadeFinanciamento(), r.tipoParcela(), r.parcelas(), false, Parcelas.MODALIDADES_VEICULO);
        Long tenant = s.exigir("frota", Acao.EDITAR);
        Equipamento atual = carregar(tenant, id);
        recusarRepetido(tenant, atual, r);
        exigirVencimentos(s, atual, r);
        EquipamentoResponseDTO salvo = super.atualizar(s, id, r);
        if (parcelas.isEmpty()) return salvo;
        gerarParcelas(s, id, parcelas);
        return buscar(s, id);
    }

    /** Uma única vez por item: depois de lançadas, as parcelas são ajustadas no Contas a Pagar. */
    private void gerarParcelas(Sessao s, Long id, List<FinanciamentoGeradoEventDTO.Parcela> parcelas) {
        Equipamento e = carregar(s.exigir("frota", Acao.EDITAR), id);
        if (Boolean.TRUE.equals(e.getFinanciamentoGerado())) return;
        e.setFinanciamentoGerado(true);
        repository.update(e);
        producer.gerado(String.valueOf(e.getEmpresaId()), new FinanciamentoGeradoEventDTO(e.getEmpresaId(), "frota:" + id,
                "Financiamento " + e.getModalidadeFinanciamento() + " — " + identificacao(e), e.getBancoFinanciamento(), e.getPlaca(), parcelas));
    }

    @Override
    protected void aplicar(Equipamento entidade, EquipamentoRequestDTO r) {
        if (r.empresaEmitenteId() != null) entidade.setEmpresaEmitenteId(Conv.longo(r.empresaEmitenteId(), "empresa_emitente_id"));
        if (r.modalidadeFinanciamento() != null) entidade.setModalidadeFinanciamento(r.modalidadeFinanciamento());
        if (r.inmetroVenc() != null) entidade.setInmetroVenc(Conv.data(r.inmetroVenc(), "inmetro_venc"));
        if (r.outrosNome() != null) entidade.setOutrosNome(r.outrosNome());
        if (r.outrosVenc() != null) entidade.setOutrosVenc(Conv.data(r.outrosVenc(), "outros_venc"));
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.serie() != null) entidade.setSerie(r.serie());
        if (r.frota() != null) entidade.setFrota(r.frota());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.marca() != null) entidade.setMarca(r.marca());
        if (r.modelo() != null) entidade.setModelo(r.modelo());
        if (r.ano() != null) entidade.setAno(r.ano());
        if (r.renavam() != null) entidade.setRenavam(r.renavam());
        if (r.chassi() != null) entidade.setChassi(r.chassi());
        if (r.kmAtual() != null) entidade.setKmAtual(Conv.decimal(r.kmAtual(), "km_atual"));
        if (r.horimetro() != null) entidade.setHorimetro(Conv.decimal(r.horimetro(), "horimetro"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
        if (r.crv() != null) entidade.setCrv(r.crv());
        if (r.estado() != null) entidade.setEstado(r.estado());
        if (r.dtKmAtual() != null) entidade.setDtKmAtual(Conv.dataHora(r.dtKmAtual(), "dt_km_atual"));
        if (r.prorietario() != null) entidade.setProrietario(r.prorietario());
        if (r.crlv() != null) entidade.setCrlv(r.crlv());
        if (r.valorAquisi_O() != null) entidade.setValorAquisi_O(Conv.decimal(r.valorAquisi_O(), "valor_aquisi__o"));
        if (r.dataAquisicao() != null) entidade.setDataAquisicao(Conv.dataHora(r.dataAquisicao(), "data_aquisicao"));
        if (r.valorEntrada() != null) entidade.setValorEntrada(Conv.decimal(r.valorEntrada(), "valor_entrada"));
        if (r.situacaoFinanceira() != null) entidade.setSituacaoFinanceira(r.situacaoFinanceira());
        if (r.quantidadeParcelas() != null) entidade.setQuantidadeParcelas(r.quantidadeParcelas());
        if (r.tipoParcela() != null) entidade.setTipoParcela(r.tipoParcela());
        if (r.valorParcela() != null) entidade.setValorParcela(Conv.decimal(r.valorParcela(), "valor_parcela"));
        if (r.parcelasPagas() != null) entidade.setParcelasPagas(r.parcelasPagas());
        if (r.dataPrimeiraParcela() != null) entidade.setDataPrimeiraParcela(Conv.dataHora(r.dataPrimeiraParcela(), "data_primeira_parcela"));
        if (r.bancoFinanciamento() != null) entidade.setBancoFinanciamento(r.bancoFinanciamento());
        if (r.dataLevantamento() != null) entidade.setDataLevantamento(Conv.dataHora(r.dataLevantamento(), "data_levantamento"));
        if (r.valorQuitacaoAtual() != null) entidade.setValorQuitacaoAtual(Conv.decimal(r.valorQuitacaoAtual(), "valor_quitacao_atual"));
        if (r.valorAtualizado() != null) entidade.setValorAtualizado(Conv.decimal(r.valorAtualizado(), "valor_atualizado"));
        if (r.desvalorizacaoAnual() != null) entidade.setDesvalorizacaoAnual(r.desvalorizacaoAnual());
        if (r.possuiImplemento() != null) entidade.setPossuiImplemento(Conv.inteiro(r.possuiImplemento(), "possui_implemento"));
        if (r.tipoImplemento() != null) entidade.setTipoImplemento(r.tipoImplemento());
        if (r.marcaImplemento() != null) entidade.setMarcaImplemento(r.marcaImplemento());
        if (r.modeloImplemento() != null) entidade.setModeloImplemento(r.modeloImplemento());
        if (r.valorImplemento() != null) entidade.setValorImplemento(Conv.decimal(r.valorImplemento(), "valor_implemento"));
        if (r.dataCompraImplemento() != null) entidade.setDataCompraImplemento(Conv.dataHora(r.dataCompraImplemento(), "data_compra_implemento"));
        if (r.obsImplemento() != null) entidade.setObsImplemento(r.obsImplemento());
        if (r.vencimentoLicencaAntt() != null) entidade.setVencimentoLicencaAntt(Conv.dataHora(r.vencimentoLicencaAntt(), "vencimento_licenca_antt"));
        if (r.cronotacografoVenc() != null) entidade.setCronotacografoVenc(Conv.dataHora(r.cronotacografoVenc(), "cronotacografo_venc"));
        if (r.seguroId() != null) entidade.setSeguroId(r.seguroId());
    }

    @Override
    protected EquipamentoResponseDTO responder(Equipamento entidade) {
        return new EquipamentoResponseDTO(entidade.getId(),
                entidade.getEmpresaEmitenteId(),
                entidade.getModalidadeFinanciamento(),
                entidade.getInmetroVenc(),
                entidade.getOutrosNome(),
                entidade.getOutrosVenc(),
                entidade.getFinanciamentoGerado(),
                entidade.getPlaca(),
                entidade.getSerie(),
                entidade.getFrota(),
                entidade.getTipo(),
                entidade.getMarca(),
                entidade.getModelo(),
                entidade.getAno(),
                entidade.getRenavam(),
                entidade.getChassi(),
                entidade.getKmAtual(),
                entidade.getHorimetro(),
                entidade.getStatus(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                entidade.getCrv(),
                entidade.getEstado(),
                entidade.getDtKmAtual(),
                entidade.getProrietario(),
                entidade.getCrlv(),
                entidade.getValorAquisi_O(),
                entidade.getDataAquisicao(),
                entidade.getSituacaoFinanceira(),
                entidade.getQuantidadeParcelas(),
                entidade.getTipoParcela(),
                entidade.getValorParcela(),
                entidade.getParcelasPagas(),
                entidade.getDataPrimeiraParcela(),
                entidade.getBancoFinanciamento(),
                entidade.getDataLevantamento(),
                entidade.getValorQuitacaoAtual(),
                entidade.getValorAtualizado(),
                entidade.getDesvalorizacaoAnual(),
                entidade.getPossuiImplemento(),
                entidade.getTipoImplemento(),
                entidade.getMarcaImplemento(),
                entidade.getModeloImplemento(),
                entidade.getValorImplemento(),
                entidade.getDataCompraImplemento(),
                entidade.getObsImplemento(),
                entidade.getVencimentoLicencaAntt(),
                entidade.getCronotacografoVenc(),
                entidade.getSeguroId(),
                entidade.getValorEntrada());
    }

    @Override
    protected Long idDe(Equipamento entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Equipamento entidade) {
        return "Equipamento " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(Equipamento entidade, EquipamentoRequestDTO r, Sessao sessao) {
        // KM e horímetro nascem zerados na entidade: no cadastro precisam vir informados
        exigir(r.kmAtual(), "KM");
        exigir(r.horimetro(), "Horímetro");
        validar(entidade);
        // código automático do veículo, quando o nº da frota não é informado
        if (entidade.getFrota() == null || entidade.getFrota().isBlank()) {
            entidade.setFrota(sequencias.proximo(entidade.getEmpresaId(), "FRT"));
        }
    }

    @Override
    protected void antesDeAtualizar(Equipamento entidade, EquipamentoRequestDTO r, Sessao sessao) {
        validar(entidade);
    }

    private static void validar(Equipamento e) {
        exigir(e.getEmpresaEmitenteId(), "Empresa do grupo");
        exigir(e.getChassi(), "Chassi");
        exigir(e.getRenavam(), "Renavam");
        exigir(e.getModelo(), "Modelo");
        exigir(e.getTipo(), "Tipo");
        exigir(e.getKmAtual(), "KM");
        exigir(e.getHorimetro(), "Horímetro");
        exigir(e.getValorAquisi_O(), "Valor de aquisição");
        exigir(e.getDataAquisicao(), "Data de aquisição");
        if (e.getPlaca() != null && e.getPlaca().length() > 20) {
            throw ApiException.invalido("A identificação/placa aceita no máximo 20 caracteres.");
        }
    }
}
