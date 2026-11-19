package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.movimentacaobancaria.MovimentacaoBancaria;
import br.com.iloca.financeiro.common.movimentacaobancaria.MovimentacaoBancariaRequestDTO;
import br.com.iloca.financeiro.common.movimentacaobancaria.MovimentacaoBancariaResponseDTO;
import br.com.iloca.financeiro.repositories.MovimentacaoBancariaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.financeiro.repositories.ContaBancariaRepository;

@Singleton
public class MovimentacaoBancariaService extends CrudService<MovimentacaoBancaria, Long, MovimentacaoBancariaRequestDTO, MovimentacaoBancariaResponseDTO> {

    private final ContaBancariaRepository repoContaBancaria;

    public MovimentacaoBancariaService(MovimentacaoBancariaRepository repository, Auditor auditor, ContaBancariaRepository repoContaBancaria) {
        super(repository, auditor, "fluxo");
        this.repoContaBancaria = repoContaBancaria;
    }

    @Override
    protected MovimentacaoBancaria nova() {
        return new MovimentacaoBancaria();
    }

    @Override
    protected void aplicar(MovimentacaoBancaria entidade, MovimentacaoBancariaRequestDTO r) {
        if (r.saldoAnterior() != null) entidade.setSaldoAnterior(Conv.decimal(r.saldoAnterior(), "saldo_anterior"));
        if (r.saldoNovo() != null) entidade.setSaldoNovo(Conv.decimal(r.saldoNovo(), "saldo_novo"));
        if (r.refTipo() != null) entidade.setRefTipo(r.refTipo());
        if (r.refId() != null) entidade.setRefId(r.refId());
        if (r.data() != null) entidade.setData(Conv.dataHora(r.data(), "data"));
        if (r.funcionario() != null) entidade.setFuncionario(r.funcionario());
        if (r.usuario() != null) entidade.setUsuario(r.usuario());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.motivo() != null) entidade.setMotivo(r.motivo());
        if (r.contaId() != null) entidade.setContaId(Conv.longo(r.contaId(), "conta_id"));
    }

    @Override
    protected MovimentacaoBancariaResponseDTO responder(MovimentacaoBancaria entidade) {
        return new MovimentacaoBancariaResponseDTO(entidade.getId(),
                entidade.getSaldoAnterior(),
                entidade.getSaldoNovo(),
                entidade.getRefTipo(),
                entidade.getRefId(),
                entidade.getData(),
                entidade.getFuncionario(),
                entidade.getUsuario(),
                entidade.getTipo(),
                entidade.getValor(),
                entidade.getMotivo(),
                entidade.getContaId());
    }

    @Override
    protected Long idDe(MovimentacaoBancaria entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(MovimentacaoBancaria entidade, MovimentacaoBancariaRequestDTO r, Sessao sessao) {
        if (entidade.getData() == null) throw ApiException.invalido("Informe o campo data.");
        if (entidade.getContaId() != null) {
            repoContaBancaria.findByIdAndEmpresaId(entidade.getContaId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: conta_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(MovimentacaoBancaria entidade, MovimentacaoBancariaRequestDTO r, Sessao sessao) {
        if (entidade.getContaId() != null) {
            repoContaBancaria.findByIdAndEmpresaId(entidade.getContaId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: conta_id."));
        }
    }
}
