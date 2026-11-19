package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO;
import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO.ParcelaDTO;
import br.com.iloca.financeiro.common.contabancaria.ContaBancaria;
import br.com.iloca.financeiro.common.despesa.Despesa;
import br.com.iloca.financeiro.common.despesa.DespesaParceladaRequestDTO;
import br.com.iloca.financeiro.repositories.DespesaLockRepository;
import br.com.iloca.financeiro.repositories.DespesaRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Conv;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Singleton
public class DespesaAcoesService {

    private static final String RECURSO = "contas_pagar";

    private final DespesaRepository despesas;
    private final DespesaLockRepository travadas;
    private final ContaBancariaAcoesService contas;
    private final SequenciaService sequencias;
    private final Auditor auditor;

    public DespesaAcoesService(DespesaRepository despesas, DespesaLockRepository travadas, ContaBancariaAcoesService contas,
                               SequenciaService sequencias, Auditor auditor) {
        this.despesas = despesas;
        this.travadas = travadas;
        this.contas = contas;
        this.sequencias = sequencias;
        this.auditor = auditor;
    }

    /** Cria uma despesa ou, havendo parcelas, uma despesa por parcela agrupadas por grupo_parcela. */
    @Transactional
    public List<Long> lancar(Sessao s, DespesaParceladaRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        if (r.descricao() == null || r.descricao().isBlank()) throw ApiException.invalido("Informe a descrição da despesa.");
        List<ParcelaDTO> parcelas = r.parcelas() == null ? List.of() : r.parcelas();
        int total = Math.max(parcelas.size(), 1);
        String grupo = total > 1 ? "G" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase() : null;
        List<Long> ids = new ArrayList<>();
        for (int i = 0; i < total; i++) {
            Object valorBruto = parcelas.isEmpty() ? r.valor() : parcelas.get(i).valor();
            Object vencBruto = parcelas.isEmpty() ? r.dataVencimento() : parcelas.get(i).dataVencimento();
            String rotulo = total > 1 ? " da parcela " + (i + 1) : "";
            BigDecimal valor = Conv.decimal(valorBruto, "valor");
            LocalDate venc = Conv.data(vencBruto, "data_vencimento");
            if (valor == null || valor.signum() <= 0) throw ApiException.invalido("Informe o valor" + rotulo + ".");
            if (venc == null) throw ApiException.invalido("Informe o vencimento" + rotulo + ".");
            Despesa d = new Despesa();
            d.setEmpresaId(tenant);
            d.setDescricao((r.descricao().trim() + (total > 1 ? " (" + (i + 1) + "/" + total + ")" : "")));
            d.setCategoria(r.categoria() == null || r.categoria().isBlank() ? "Geral" : r.categoria());
            d.setFornecedor(r.fornecedor());
            d.setDataCompetencia(Conv.data(r.dataCompetencia(), "data_competencia"));
            d.setDataVencimento(venc);
            d.setValor(valor);
            d.setStatusDisp("pendente");
            d.setObservacoes(r.observacoes());
            d.setPlaca(r.placa());
            d.setAntigo(false);
            d.setOrigem(r.origem());
            d.setNumDesp(sequencias.proximo(tenant, "DESP"));
            d.setGrupoParcela(grupo);
            if (total > 1) {
                d.setParcelaNum(i + 1);
                d.setParcelaTotal(total);
            }
            Despesa salva = despesas.save(d);
            ids.add(salva.getId());
            auditor.registrar(s, "CRIAR", "despesas", salva.getId(), "%s %s - R$ %s venc. %s".formatted(salva.getNumDesp(), salva.getDescricao(), valor, venc));
        }
        return ids;
    }

    @Transactional
    public void baixar(Sessao s, Long id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        Despesa d = carregar(tenant, id);
        if ("pago".equals(d.getStatusDisp())) throw ApiException.conflito("Esta despesa já está paga.");
        ContaBancaria conta = contas.travar(tenant, Conv.longo(r.contaBancoId(), "conta_banco_id"));
        BigDecimal valorPago = r.valorPago() == null ? d.getValor() : Conv.decimal(r.valorPago(), "valor_pago");
        if (valorPago == null || valorPago.signum() <= 0) throw ApiException.invalido("Informe o valor pago.");
        LocalDate data = Conv.data(r.dataPagamento(), "data_pagamento");
        contas.movimentar(conta, valorPago.negate(), "saida", "Pagamento %s: %s".formatted(d.getNumDesp(), d.getDescricao()), s, "despesa", String.valueOf(id));
        d.setStatusDisp("pago");
        d.setValorPago(valorPago);
        d.setDataPagamento(data == null ? LocalDate.now() : data);
        d.setContaBancoId(String.valueOf(conta.getId()));
        d.setContaBanco(conta.getNome() != null ? conta.getNome() : conta.getBanco());
        despesas.update(d);
        auditor.registrar(s, "PAGAR", "despesas", id, "%s paga: R$ %s (previsto R$ %s) conta %s".formatted(d.getNumDesp(), valorPago, d.getValor(), d.getContaBanco()));
    }

    @Transactional
    public void estornar(Sessao s, Long id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        String motivo = Motivos.exigir(r.motivo());
        Despesa d = carregar(tenant, id);
        if (!"pago".equals(d.getStatusDisp())) throw ApiException.conflito("Apenas despesas pagas podem ser estornadas.");
        if (d.getContaBancoId() != null && d.getContaBancoId().matches("\\d+")) {
            contas.travarOpcional(tenant, Long.valueOf(d.getContaBancoId())).ifPresent(conta -> {
                BigDecimal devolver = d.getValorPago() != null ? d.getValorPago() : d.getValor();
                contas.movimentar(conta, devolver, "estorno", "Estorno %s: %s".formatted(d.getNumDesp(), motivo), s, "despesa", String.valueOf(id));
            });
        }
        d.setStatusDisp("pendente");
        d.setDataPagamento(null);
        d.setValorPago(null);
        d.setContaBancoId(null);
        d.setContaBanco(null);
        despesas.update(d);
        auditor.registrar(s, "ESTORNAR", "despesas", id, "%s voltou para pendente. Motivo: %s".formatted(d.getNumDesp(), motivo));
    }

    private Despesa carregar(Long tenant, Long id) {
        return travadas.findByEmpresaIdAndIdForUpdate(tenant, id).orElseThrow(() -> ApiException.naoEncontrado("Despesa não encontrada."));
    }
}
