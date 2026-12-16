package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.estoqueitem.EstoqueItem;
import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacao;
import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacaoResponseDTO;
import br.com.iloca.cadastros.repositories.EstoqueItemRepository;
import br.com.iloca.cadastros.repositories.EstoqueMovimentacaoRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import com.fasterxml.jackson.annotation.JsonProperty;
import io.micronaut.serde.annotation.Serdeable;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Entradas do almoxarifado: atualizam o saldo do item e o custo (maior entre os 3 últimos custos de compra). */
@Singleton
public class EstoqueMovimentoAcoesService {

    private static final String RECURSO = "estoque";

    @Serdeable
    public record Movimento(
            @JsonProperty("codigo") String codigo,
            @JsonProperty("quantidade") Object quantidade,
            @JsonProperty("motivo") String motivo,
            @JsonProperty("observacoes") String observacoes,
            @JsonProperty("custo_unitario") Object custoUnitario,
            @JsonProperty("fornecedor") String fornecedor) {}

    private final EstoqueItemRepository itens;
    private final EstoqueMovimentacaoRepository movimentos;
    private final Auditor auditor;

    public EstoqueMovimentoAcoesService(EstoqueItemRepository itens, EstoqueMovimentacaoRepository movimentos, Auditor auditor) {
        this.itens = itens;
        this.movimentos = movimentos;
        this.auditor = auditor;
    }

    /** Movimentações do item (mais recentes primeiro). {@code apenasEntradas} traz só as compras. */
    @Transactional
    public List<EstoqueMovimentacaoResponseDTO> historico(Sessao s, String codigo, boolean apenasEntradas, int limite) {
        Long tenant = s.exigir(RECURSO, Acao.VER);
        if (codigo == null || codigo.isBlank()) return List.of();
        return movimentos.findByEmpresaIdAndCodigoOrderByIdDesc(tenant, codigo).stream()
                .filter(m -> !apenasEntradas || "entrada".equals(m.getTipo()))
                .limit(Math.max(1, limite))
                .map(m -> new EstoqueMovimentacaoResponseDTO(m.getId(), m.getEstoqueId(), m.getCodigo(), m.getDescricao(), m.getTipo(),
                        m.getQuantidade(), m.getSaldoAnterior(), m.getSaldoNovo(), m.getMotivo(), m.getObservacoes(), m.getOrigem(),
                        m.getUsuario(), m.getCriadoEm(), m.getCustoUnitario(), m.getFornecedor()))
                .toList();
    }

    @Transactional
    public void registrar(Sessao s, Movimento r) {
        Long tenant = s.exigir(RECURSO, Acao.EDITAR);
        if (r.codigo() == null || r.codigo().isBlank()) throw ApiException.invalido("Informe o item do estoque.");
        BigDecimal qtd = Conv.decimal(r.quantidade(), "quantidade");
        if (qtd == null || qtd.signum() <= 0) throw ApiException.invalido("A quantidade deve ser maior que zero.");
        BigDecimal custo = Conv.decimal(r.custoUnitario(), "custo_unitario");
        if (custo == null || custo.signum() <= 0) throw ApiException.invalido("Informe o custo unitário.");

        EstoqueItem item = itens.findByEmpresaIdAndCodigo(tenant, r.codigo())
                .orElseThrow(() -> ApiException.naoEncontrado("Item do estoque não encontrado."));
        BigDecimal anterior = item.getQuantidade() == null ? BigDecimal.ZERO : item.getQuantidade();
        BigDecimal novo = anterior.add(qtd);

        EstoqueMovimentacao m = new EstoqueMovimentacao();
        m.setEmpresaId(tenant);
        m.setEstoqueId(item.getId());
        m.setCodigo(item.getCodigo());
        m.setDescricao(item.getDescricao());
        m.setTipo("entrada");
        m.setQuantidade(qtd);
        m.setSaldoAnterior(anterior);
        m.setSaldoNovo(novo);
        m.setMotivo(r.motivo());
        m.setObservacoes(r.observacoes());
        m.setOrigem("manual");
        m.setUsuario(s.nome());
        m.setCriadoEm(LocalDateTime.now());
        m.setCustoUnitario(custo);
        m.setFornecedor(r.fornecedor());
        EstoqueMovimentacao salva = movimentos.save(m);

        item.setQuantidade(novo);
        item.setCustoUnitario(movimentos.findByEmpresaIdAndCodigoOrderByIdDesc(tenant, item.getCodigo()).stream()
                .filter(x -> "entrada".equals(x.getTipo()) && x.getCustoUnitario() != null && x.getCustoUnitario().signum() > 0)
                .limit(3)
                .map(EstoqueMovimentacao::getCustoUnitario)
                .max(BigDecimal::compareTo)
                .orElse(custo));
        item.setAtualizadoEm(LocalDateTime.now());
        itens.update(item);
        auditor.registrar(s, "MOVIMENTAR", RECURSO, salva.getId(), "entrada " + qtd + " de " + item.getCodigo());
    }
}
