package br.com.iloca.financeiro.services;

import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO;
import br.com.iloca.financeiro.common.acao.AcaoFinanceiraRequestDTO.ParcelaDTO;
import br.com.iloca.financeiro.common.contabancaria.ContaBancaria;
import br.com.iloca.financeiro.common.despesa.Despesa;
import br.com.iloca.financeiro.common.despesa.DespesaParceladaRequestDTO;
import br.com.iloca.financeiro.common.despesa.QuitacaoLoteRequestDTO;
import br.com.iloca.financeiro.common.despesa.QuitacaoLoteResponseDTO;
import br.com.iloca.financeiro.common.despesa.Rateio;
import br.com.iloca.financeiro.common.despesa.RateioItem;
import br.com.iloca.financeiro.repositories.DespesaLockRepository;
import br.com.iloca.financeiro.repositories.DespesaRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.ConfirmacaoSenha;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Conv;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.LinkedHashSet;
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
    private final ConfirmacaoSenha confirmacaoSenha;
    private final RateioJson rateios;

    public DespesaAcoesService(DespesaRepository despesas, DespesaLockRepository travadas, ContaBancariaAcoesService contas,
                               SequenciaService sequencias, Auditor auditor, ConfirmacaoSenha confirmacaoSenha,
                               RateioJson rateios) {
        this.rateios = rateios;
        this.confirmacaoSenha = confirmacaoSenha;
        this.despesas = despesas;
        this.travadas = travadas;
        this.contas = contas;
        this.sequencias = sequencias;
        this.auditor = auditor;
    }

    /** Cria uma despesa ou, havendo parcelas, uma despesa por parcela agrupadas por grupo_parcela. */
    @Transactional
    public List<Long> lancar(Sessao s, DespesaParceladaRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.CRIAR);
        if (r.descricao() == null || r.descricao().isBlank()) throw ApiException.invalido("Informe a descrição da despesa.");
        List<ParcelaDTO> parcelas = r.parcelas() == null ? List.of() : r.parcelas();
        int total = Math.max(parcelas.size(), 1);
        String grupo = total > 1 ? "G" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase() : null;
        List<Long> ids = new ArrayList<>();
        // o rateio é informado sobre o total do boleto; cada parcela recebe a mesma proporção
        List<RateioItem> rateio = null;
        if (r.rateio() != null && !r.rateio().isEmpty()) {
            BigDecimal soma = BigDecimal.ZERO;
            for (Object bruto : parcelas.isEmpty() ? java.util.Collections.singletonList(r.valor()) : parcelas.stream().map(ParcelaDTO::valor).toList()) {
                BigDecimal v = Conv.decimal(bruto, "valor");
                if (v == null || v.signum() <= 0) throw ApiException.invalido("Informe o valor de todos os pagamentos.");
                soma = soma.add(v);
            }
            rateio = Rateio.validar(r.rateio(), soma);
        }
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
            d.setPlaca(rateio == null ? r.placa() : null);
            if (rateio != null) d.setRateio(rateios.texto(Rateio.proporcional(rateio, valor)));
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
        pagar(s, d, conta, valorPago, data, "");
    }

    /**
     * Quita várias despesas de uma vez, tudo ou nada. O valor pago (pode ser menor que a soma: desconto na quitação)
     * é dividido entre as contas na proporção do valor de cada uma; o centavo que sobra do arredondamento vai na última.
     * Cada conta fica paga com a sua parte, então o estorno continua sendo feito conta a conta.
     */
    @Transactional
    public QuitacaoLoteResponseDTO quitarEmLote(Sessao s, QuitacaoLoteRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        LinkedHashSet<Long> ids = new LinkedHashSet<>();
        for (Object id : r.ids() == null ? List.of() : r.ids()) ids.add(Conv.longo(id, "ids"));
        ids.remove(null);
        if (ids.isEmpty()) throw ApiException.invalido("Selecione as contas a quitar.");
        if (ids.size() > 500) throw ApiException.invalido("Selecione no máximo 500 contas por vez.");
        BigDecimal valorPago = Conv.decimal(r.valorPago(), "valor_pago");
        if (valorPago == null || valorPago.signum() <= 0) throw ApiException.invalido("Informe o valor pago.");
        valorPago = valorPago.setScale(2, RoundingMode.HALF_UP);
        LocalDate data = Conv.data(r.dataPagamento(), "data_pagamento");

        // ordem fixa (vencimento, id) para a divisão ser sempre a mesma e evitar travas cruzadas
        List<Despesa> lista = new ArrayList<>();
        for (Long id : ids.stream().sorted().toList()) lista.add(carregar(tenant, id));
        List<String> pagas = lista.stream().filter(d -> "pago".equals(d.getStatusDisp())).map(Despesa::getNumDesp).toList();
        if (!pagas.isEmpty()) throw ApiException.conflito("Já estão pagas: " + String.join(", ", pagas) + ". Tire-as da seleção.");
        lista.sort(Comparator.comparing(Despesa::getDataVencimento, Comparator.nullsLast(Comparator.naturalOrder())).thenComparing(Despesa::getId));
        BigDecimal total = lista.stream().map(d -> d.getValor() == null ? BigDecimal.ZERO : d.getValor()).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (total.signum() <= 0) throw ApiException.invalido("As contas selecionadas não têm valor a pagar.");
        if (valorPago.compareTo(total) > 0) {
            throw ApiException.invalido("O valor pago (R$ %s) não pode ser maior que o total das contas (R$ %s).".formatted(valorPago, total));
        }

        ContaBancaria conta = contas.travar(tenant, Conv.longo(r.contaBancoId(), "conta_banco_id"));
        String lote = " (quitação em lote de %d contas: previsto R$ %s, pago R$ %s)".formatted(lista.size(), total, valorPago);
        BigDecimal distribuido = BigDecimal.ZERO;
        for (int i = 0; i < lista.size(); i++) {
            Despesa d = lista.get(i);
            BigDecimal parte = i == lista.size() - 1
                    ? valorPago.subtract(distribuido)
                    : valorPago.multiply(d.getValor() == null ? BigDecimal.ZERO : d.getValor()).divide(total, 2, RoundingMode.HALF_UP);
            if (parte.signum() <= 0) throw ApiException.invalido("Valor pago muito baixo para dividir entre " + lista.size() + " contas.");
            distribuido = distribuido.add(parte);
            pagar(s, d, conta, parte, data, lote);
        }
        return new QuitacaoLoteResponseDTO(lista.size(), total, valorPago, total.subtract(valorPago));
    }

    /** Baixa uma despesa: tira o valor da conta bancária e marca como paga. */
    private void pagar(Sessao s, Despesa d, ContaBancaria conta, BigDecimal valorPago, LocalDate data, String complemento) {
        Long id = d.getId();
        contas.movimentar(conta, valorPago.negate(), "saida", "Pagamento %s: %s".formatted(d.getNumDesp(), d.getDescricao()), s, "despesa", String.valueOf(id));
        d.setStatusDisp("pago");
        d.setValorPago(valorPago);
        d.setDataPagamento(data == null ? LocalDate.now() : data);
        d.setContaBancoId(String.valueOf(conta.getId()));
        d.setContaBanco(conta.getNome() != null ? conta.getNome() : conta.getBanco());
        despesas.update(d);
        auditor.registrar(s, "PAGAR", "despesas", id, "%s paga: R$ %s (previsto R$ %s) conta %s%s".formatted(d.getNumDesp(), valorPago, d.getValor(), d.getContaBanco(), complemento));
    }

    @Transactional
    public void estornar(Sessao s, String authorization, Long id, AcaoFinanceiraRequestDTO r) {
        s.exigir(RECURSO, Acao.VER);
        Long tenant = s.exigirAcao(AcoesPermissao.CONTAS_PAGAR_ESTORNAR, "estornar pagamentos");
        String motivo = Motivos.exigir(r.motivo());
        confirmacaoSenha.exigir(authorization, r.senha());
        Despesa d = carregar(tenant, id);
        if (!"pago".equals(d.getStatusDisp())) throw ApiException.conflito("Apenas despesas pagas podem ser estornadas.");
        // o saldo é acertado na conta escolhida na tela; sem escolha, na conta usada no pagamento
        Long contaId = Conv.longo(r.contaBancoId(), "conta_banco_id");
        if (contaId == null && d.getContaBancoId() != null && d.getContaBancoId().matches("\\d+")) contaId = Long.valueOf(d.getContaBancoId());
        String acertada = "sem conta (saldo não alterado)";
        if (contaId != null) {
            ContaBancaria conta = contas.travar(tenant, contaId);
            BigDecimal devolver = d.getValorPago() != null ? d.getValorPago() : d.getValor();
            contas.movimentar(conta, devolver, "estorno", "Estorno %s: %s".formatted(d.getNumDesp(), motivo), s, "despesa", String.valueOf(id));
            acertada = "saldo acertado na conta " + (conta.getNome() != null ? conta.getNome() : conta.getBanco());
        }
        d.setStatusDisp("pendente");
        d.setDataPagamento(null);
        d.setValorPago(null);
        d.setContaBancoId(null);
        d.setContaBanco(null);
        despesas.update(d);
        auditor.registrar(s, "ESTORNAR", "despesas", id, "%s voltou para pendente, %s. Motivo: %s".formatted(d.getNumDesp(), acertada, motivo));
    }

    /**
     * Renegocia uma conta em aberto. Com "valor_pago", paga essa parte agora (a conta original fica paga por esse valor)
     * e o restante vira uma nova conta com o vencimento "nova_data". Sem pagamento, só muda o vencimento e o valor.
     * "novo_saldo" é o valor do restante (com juros ou desconto); se não vier, é o valor menos o pago.
     */
    @Transactional
    public void renegociar(Sessao s, Long id, AcaoFinanceiraRequestDTO r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        Despesa d = carregar(tenant, id);
        if ("pago".equals(d.getStatusDisp())) throw ApiException.conflito("Esta despesa já está paga.");
        BigDecimal informado = Conv.decimal(r.valorPago(), "valor_pago");
        BigDecimal pago = informado == null ? BigDecimal.ZERO : informado;
        if (pago.signum() < 0) throw ApiException.invalido("O valor pago não pode ser negativo.");
        if (pago.compareTo(d.getValor()) >= 0) throw ApiException.invalido("O pagamento parcial precisa ser menor que o valor da conta. Para quitar, use o botão de pagamento.");
        BigDecimal restante = Conv.decimal(r.novoSaldo(), "novo_saldo");
        if (restante == null) restante = d.getValor().subtract(pago);
        if (restante.signum() <= 0) throw ApiException.invalido("Informe o valor do restante.");
        LocalDate vencimento = Conv.data(r.novaData(), "nova_data");
        if (vencimento == null) throw ApiException.invalido("Informe o vencimento do restante.");

        BigDecimal valorAnterior = d.getValor();
        LocalDate vencimentoAnterior = d.getDataVencimento();
        String nota = "Renegociada em %s: valor R$ %s venc. %s".formatted(dataBr(LocalDate.now()), valorAnterior, dataBr(vencimentoAnterior));

        List<RateioItem> rateio = rateios.ler(d.getRateio());
        if (pago.signum() == 0) {
            if (rateio != null) d.setRateio(rateios.texto(Rateio.proporcional(rateio, restante)));
            d.setValor(restante);
            d.setDataVencimento(vencimento);
            d.setObservacoes(juntar(d.getObservacoes(), nota));
            despesas.update(d);
            auditor.registrar(s, "RENEGOCIAR", "despesas", id, "%s: R$ %s venc. %s -> R$ %s venc. %s".formatted(
                    d.getNumDesp(), valorAnterior, vencimentoAnterior, restante, vencimento));
            return;
        }

        Despesa resto = new Despesa();
        resto.setEmpresaId(tenant);
        resto.setNumDesp(sequencias.proximo(tenant, "DESP"));
        resto.setDescricao(restanteDe(d.getDescricao()));
        resto.setCategoria(d.getCategoria());
        resto.setFornecedor(d.getFornecedor());
        resto.setPlaca(d.getPlaca());
        if (rateio != null) resto.setRateio(rateios.texto(Rateio.proporcional(rateio, restante)));
        resto.setDataCompetencia(d.getDataCompetencia());
        resto.setDataVencimento(vencimento);
        resto.setValor(restante);
        resto.setStatusDisp("pendente");
        resto.setAntigo(d.getAntigo());
        // os vínculos acompanham o restante: retornar medição ou desfazer ajuda continua alcançando as duas partes
        resto.setMedicaoId(d.getMedicaoId());
        resto.setOsId(d.getOsId());
        resto.setOsItemId(d.getOsItemId());
        resto.setOrigem(d.getOrigem());
        resto.setGrupoParcela(d.getGrupoParcela());
        resto.setParcelaNum(d.getParcelaNum());
        resto.setParcelaTotal(d.getParcelaTotal());
        resto.setObservacoes(juntar(d.getObservacoes(), "Restante de " + d.getNumDesp() + ". " + nota));
        Despesa salvo = despesas.save(resto);

        d.setValor(pago);
        if (rateio != null) d.setRateio(rateios.texto(Rateio.proporcional(rateio, pago)));
        d.setObservacoes(juntar(d.getObservacoes(), nota + ". Pagamento parcial; restante em " + salvo.getNumDesp()));
        despesas.update(d);
        baixar(s, id, r);
        auditor.registrar(s, "RENEGOCIAR", "despesas", id, "%s: R$ %s -> pago R$ %s, restante R$ %s em %s venc. %s".formatted(
                d.getNumDesp(), valorAnterior, pago, restante, salvo.getNumDesp(), vencimento));
    }

    private static String dataBr(LocalDate data) {
        return data == null ? "-" : data.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"));
    }

    private static String juntar(String atual, String nota) {
        return atual == null || atual.isBlank() ? nota : atual + " | " + nota;
    }

    /** "Pneus" vira "Pneus (restante)", sem repetir o sufixo nem passar do tamanho da coluna. */
    private static String restanteDe(String descricao) {
        String base = descricao == null ? "" : descricao.replace(" (restante)", "");
        return (base.length() > 240 ? base.substring(0, 240) : base) + " (restante)";
    }

    private Despesa carregar(Long tenant, Long id) {
        return travadas.findByEmpresaIdAndIdForUpdate(tenant, id).orElseThrow(() -> ApiException.naoEncontrado("Despesa não encontrada."));
    }
}
