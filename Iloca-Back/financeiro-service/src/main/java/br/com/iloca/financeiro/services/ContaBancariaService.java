package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.contabancaria.ContaBancaria;
import br.com.iloca.financeiro.common.contabancaria.ContaBancariaRequestDTO;
import br.com.iloca.financeiro.common.contabancaria.ContaBancariaResponseDTO;
import br.com.iloca.financeiro.repositories.ContaBancariaRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class ContaBancariaService extends CrudService<ContaBancaria, Long, ContaBancariaRequestDTO, ContaBancariaResponseDTO> {


    public ContaBancariaService(ContaBancariaRepository repository, Auditor auditor) {
        super(repository, auditor, "fluxo");

    }

    @Override
    protected ContaBancaria nova() {
        return new ContaBancaria();
    }

    @Override
    protected void aplicar(ContaBancaria entidade, ContaBancariaRequestDTO r) {
        if (r.banco() != null) entidade.setBanco(r.banco());
        if (r.nome() != null) entidade.setNome(r.nome());
        if (r.conta() != null) entidade.setConta(r.conta());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (entidade.getId() == null && r.saldo() != null) entidade.setSaldo(Conv.decimal(r.saldo(), "saldo"));
        if (r.saldoPolpanca() != null) entidade.setSaldoPolpanca(Conv.decimal(r.saldoPolpanca(), "saldo_polpanca"));
        // a tela manda a caixa "Entra no fluxo de caixa" como true/false; no banco é 1/0
        if (r.fluxo() != null) {
            Boolean noFluxo = Conv.bool(r.fluxo());
            if (noFluxo != null) entidade.setFluxo(noFluxo ? 1 : 0);
        }
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
        if (r.agencia() != null) entidade.setAgencia(r.agencia());
    }

    @Override
    protected ContaBancariaResponseDTO responder(ContaBancaria entidade) {
        return new ContaBancariaResponseDTO(entidade.getId(),
                entidade.getBanco(),
                entidade.getNome(),
                entidade.getConta(),
                entidade.getTipo(),
                entidade.getSaldo(),
                entidade.getSaldoPolpanca(),
                entidade.getFluxo() == null || entidade.getFluxo() != 0,
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                entidade.getAgencia());
    }

    @Override
    protected Long idDe(ContaBancaria entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(ContaBancaria entidade) {
        return "ContaBancaria " + entidade.getId() + " - " + entidade.getNome();
    }

    @Override
    protected void antesDeCriar(ContaBancaria entidade, ContaBancariaRequestDTO r, Sessao sessao) {


    }
}
