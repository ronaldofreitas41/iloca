package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.medicao.Medicao;
import br.com.iloca.operacao.common.medicao.MedicaoRequestDTO;
import br.com.iloca.operacao.common.medicao.MedicaoResponseDTO;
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

@Singleton
public class MedicaoService extends CrudService<Medicao, Long, MedicaoRequestDTO, MedicaoResponseDTO> {

    private final Json json;
    private final SequenciaService sequencias;

    private final VendaRepository vendas;

    public MedicaoService(MedicaoRepository repository, Auditor auditor, Json json, SequenciaService sequencias,
                          VendaRepository vendas) {
        super(repository, auditor, "medicoes");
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
        faturarVendas(entidade, "faturada", true);
    }

    /** Excluir a medição devolve as vendas/avarias que ela havia faturado para "pendente". */
    @Override
    protected void antesDeExcluir(Medicao entidade, Sessao sessao) {
        faturarVendas(entidade, "pendente", false);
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
