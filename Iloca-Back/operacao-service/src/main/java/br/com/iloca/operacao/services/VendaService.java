package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.venda.Venda;
import br.com.iloca.operacao.common.venda.VendaRequestDTO;
import br.com.iloca.operacao.common.venda.VendaResponseDTO;
import br.com.iloca.operacao.repositories.VendaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Ids;

@Singleton
public class VendaService extends CrudService<Venda, String, VendaRequestDTO, VendaResponseDTO> {

    private final Json json;
    private final SequenciaService sequencias;

    public VendaService(VendaRepository repository, Auditor auditor, Json json, SequenciaService sequencias) {
        super(repository, auditor, "venda_avaria");
        this.json = json;
        this.sequencias = sequencias;
    }

    @Override
    protected Venda nova() {
        return new Venda();
    }

    @Override
    protected void aplicar(Venda entidade, VendaRequestDTO r) {
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.cliente() != null) entidade.setCliente(r.cliente());
        if (r.data() != null) entidade.setData(Conv.data(r.data(), "data"));
        if (r.documento() != null) entidade.setDocumento(r.documento());
        if (r.tipoDocumento() != null) entidade.setTipoDocumento(r.tipoDocumento());
        if (r.contato() != null) entidade.setContato(br.com.iloca.shared.util.Mascaras.telefone(r.contato()));
        if (r.pagamento() != null) entidade.setPagamento(r.pagamento());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.subTotal() != null) entidade.setSubTotal(Conv.decimal(r.subTotal(), "sub_total"));
        if (r.desconto() != null) entidade.setDesconto(Conv.decimal(r.desconto(), "desconto"));
        if (r.total() != null) entidade.setTotal(Conv.decimal(r.total(), "total"));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.faturada() != null) entidade.setFaturada(Conv.bool(r.faturada()));
        if (r.vencimento() != null) entidade.setVencimento(Conv.data(r.vencimento(), "vencimento"));
        if (r.avaria() != null) entidade.setAvaria(Conv.bool(r.avaria()));
        if (r.emMedicao() != null) entidade.setEmMedicao(Conv.bool(r.emMedicao()));
        if (r.sinalMedicao() != null) entidade.setSinalMedicao(r.sinalMedicao());
        if (r.placaMedicao() != null) entidade.setPlacaMedicao(r.placaMedicao());
        if (r.fotos() != null) entidade.setFotos(json.paraTexto(r.fotos()));
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected VendaResponseDTO responder(Venda entidade) {
        return new VendaResponseDTO(entidade.getId(),
                entidade.getNumero(),
                entidade.getCliente(),
                entidade.getData(),
                entidade.getDocumento(),
                entidade.getTipoDocumento(),
                entidade.getContato(),
                entidade.getPagamento(),
                entidade.getObservacoes(),
                entidade.getSubTotal(),
                entidade.getDesconto(),
                entidade.getTotal(),
                entidade.getStatus(),
                entidade.getFaturada(),
                entidade.getVencimento(),
                entidade.getAvaria(),
                entidade.getEmMedicao(),
                entidade.getSinalMedicao(),
                entidade.getPlacaMedicao(),
                json.paraObjeto(entidade.getFotos()),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm());
    }

    @Override
    protected String idDe(Venda entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Venda entidade) {
        return "Venda " + entidade.getId() + " - " + entidade.getNumero();
    }

    /**
     * Venda/avaria em medição (+/-): quem dá baixa como faturada é o sistema, ao puxar o número na medição.
     * O usuário não troca o status de/para "faturada" por aqui.
     */
    @Override
    @io.micronaut.transaction.annotation.Transactional
    public VendaResponseDTO atualizar(Sessao sessao, String id, VendaRequestDTO r) {
        Venda atual = carregar(sessao.exigir("venda_avaria", br.com.iloca.shared.security.Acao.EDITAR), id);
        if (Boolean.TRUE.equals(atual.getEmMedicao()) && r.status() != null && !r.status().equals(atual.getStatus())
                && ("faturada".equals(atual.getStatus()) || "faturada".equals(r.status()))) {
            throw ApiException.invalido("Venda/avaria em medição: o status é controlado pelo sistema (baixa automática ao entrar na medição).");
        }
        return super.atualizar(sessao, id, r);
    }

    @Override
    protected void antesDeCriar(Venda entidade, VendaRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getCliente() == null || entidade.getCliente().isBlank()) throw ApiException.invalido("Informe o campo cliente.");
        if (entidade.getData() == null) throw ApiException.invalido("Informe o campo data.");
        // O número é gerado pelo sistema (VEND-000001...) quando não informado; a checagem vem depois, não antes.
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "VEND"));
        }

    }
}
