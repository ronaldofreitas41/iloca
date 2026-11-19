package br.com.iloca.comercial.services;

import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamento;
import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamentoRequestDTO;
import br.com.iloca.comercial.common.contratoequipamento.ContratoEquipamentoResponseDTO;
import br.com.iloca.comercial.repositories.ContratoEquipamentoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.comercial.repositories.ContratoRepository;

@Singleton
public class ContratoEquipamentoService extends CrudService<ContratoEquipamento, Long, ContratoEquipamentoRequestDTO, ContratoEquipamentoResponseDTO> {

    private final ContratoRepository repoContrato;

    public ContratoEquipamentoService(ContratoEquipamentoRepository repository, Auditor auditor, ContratoRepository repoContrato) {
        super(repository, auditor, "contratos");
        this.repoContrato = repoContrato;
    }

    @Override
    protected ContratoEquipamento nova() {
        return new ContratoEquipamento();
    }

    @Override
    protected void aplicar(ContratoEquipamento entidade, ContratoEquipamentoRequestDTO r) {
        if (r.contratoId() != null) entidade.setContratoId(Conv.longo(r.contratoId(), "contrato_id"));
        if (r.equipamentoId() != null) entidade.setEquipamentoId(Conv.longo(r.equipamentoId(), "equipamento_id"));
        if (r.origem() != null) entidade.setOrigem(r.origem());
        if (r.placa() != null) entidade.setPlaca(r.placa());
        if (r.modelo() != null) entidade.setModelo(r.modelo());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.horas() != null) entidade.setHoras(Conv.decimal(r.horas(), "horas"));
        if (r.cobranca() != null) entidade.setCobranca(r.cobranca());
        if (r.valorHora() != null) entidade.setValorHora(Conv.decimal(r.valorHora(), "valor_hora"));
        if (r.turno() != null) entidade.setTurno(Conv.inteiro(r.turno(), "turno"));
    }

    @Override
    protected ContratoEquipamentoResponseDTO responder(ContratoEquipamento entidade) {
        return new ContratoEquipamentoResponseDTO(entidade.getId(),
                entidade.getContratoId(),
                entidade.getEquipamentoId(),
                entidade.getOrigem(),
                entidade.getPlaca(),
                entidade.getModelo(),
                entidade.getTipo(),
                entidade.getValor(),
                entidade.getHoras(),
                entidade.getCobranca(),
                entidade.getValorHora(),
                entidade.getTurno());
    }

    @Override
    protected Long idDe(ContratoEquipamento entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(ContratoEquipamento entidade) {
        return "ContratoEquipamento " + entidade.getId() + " - " + entidade.getPlaca();
    }

    @Override
    protected void antesDeCriar(ContratoEquipamento entidade, ContratoEquipamentoRequestDTO r, Sessao sessao) {
        if (entidade.getContratoId() == null) throw ApiException.invalido("Informe o campo contrato_id.");
        if (entidade.getContratoId() != null) {
            repoContrato.findByIdAndEmpresaId(entidade.getContratoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: contrato_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(ContratoEquipamento entidade, ContratoEquipamentoRequestDTO r, Sessao sessao) {
        if (entidade.getContratoId() != null) {
            repoContrato.findByIdAndEmpresaId(entidade.getContratoId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: contrato_id."));
        }
    }
}
