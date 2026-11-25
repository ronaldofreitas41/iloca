package br.com.iloca.financeiro.services;

import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotorista;
import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotoristaRequestDTO;
import br.com.iloca.financeiro.common.ajudamotorista.AjudaMotoristaResponseDTO;
import br.com.iloca.financeiro.repositories.AjudaMotoristaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.sequence.SequenciaService;

@Singleton
public class AjudaMotoristaService extends CrudService<AjudaMotorista, Long, AjudaMotoristaRequestDTO, AjudaMotoristaResponseDTO> {

    private final SequenciaService sequencias;

    public AjudaMotoristaService(AjudaMotoristaRepository repository, Auditor auditor, SequenciaService sequencias) {
        super(repository, auditor, "ajudas_motoristas");
        this.sequencias = sequencias;
    }

    @Override
    protected AjudaMotorista nova() {
        return new AjudaMotorista();
    }

    @Override
    protected void aplicar(AjudaMotorista entidade, AjudaMotoristaRequestDTO r) {
        if (r.numero() != null) entidade.setNumero(r.numero());
        if (r.pix() != null) entidade.setPix(r.pix());
        if (r.agencia() != null) entidade.setAgencia(r.agencia());
        if (r.conta() != null) entidade.setConta(r.conta());
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.confirmaUser() != null) entidade.setConfirmaUser(r.confirmaUser());
        if (r.empresa() != null) entidade.setEmpresa(r.empresa());
        if (r.motorista() != null) entidade.setMotorista(r.motorista());
        if (r.telefone() != null) entidade.setTelefone(Mascaras.telefone(r.telefone()));
        if (r.data() != null) entidade.setData(Conv.dataHora(r.data(), "data"));
        if (r.formaPagamento() != null) entidade.setFormaPagamento(r.formaPagamento());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.despesaId() != null) entidade.setDespesaId(Conv.longo(r.despesaId(), "despesa_id"));
        if (r.mesesTratados() != null) entidade.setMesesTratados(r.mesesTratados());
        if (r.recorrente() != null) entidade.setRecorrente(Conv.inteiro(r.recorrente(), "recorrente"));
    }

    @Override
    protected AjudaMotoristaResponseDTO responder(AjudaMotorista entidade) {
        return new AjudaMotoristaResponseDTO(entidade.getId(),
                entidade.getNumero(),
                entidade.getPix(),
                entidade.getAgencia(),
                entidade.getConta(),
                entidade.getValor(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getConfirmaUser(),
                entidade.getEmpresa(),
                entidade.getMotorista(),
                entidade.getTelefone(),
                entidade.getData(),
                entidade.getFormaPagamento(),
                entidade.getPlaca(),
                entidade.getDespesaId(),
                entidade.getMesesTratados(),
                entidade.getRecorrente());
    }

    @Override
    protected Long idDe(AjudaMotorista entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(AjudaMotorista entidade) {
        return "AjudaMotorista " + entidade.getId() + " - " + entidade.getNumero();
    }

    @Override
    protected void antesDeCriar(AjudaMotorista entidade, AjudaMotoristaRequestDTO r, Sessao sessao) {
        if (entidade.getNumero() == null || entidade.getNumero().isBlank()) {
            entidade.setNumero(sequencias.proximo(entidade.getEmpresaId(), "AJU"));
        }

    }
}
