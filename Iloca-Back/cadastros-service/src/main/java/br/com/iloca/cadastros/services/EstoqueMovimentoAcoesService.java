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

/** Entradas, saídas e ajustes do almoxarifado: atualiza o saldo do item e guarda custo/fornecedor das compras. */
@Singleton
public class EstoqueMovimentoAcoesService {

    private static final String RECURSO = "estoque";

    @Serdeable
    public record Movimento(
            @JsonProperty("codigo") String codigo,
            @JsonProperty("tipo") String tipo,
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
        String tipo = r.tipo() == null ? "" : r.tipo().trim();
        if (!List.of("entrada", "saida", "ajuste").contains(tipo)) throw ApiException.invalido("Tipo de movimentação inválido.");
        BigDecimal qtd = Conv.decimal(r.quantidade(), "quantidade");
        if (qtd == null) throw ApiException.invalido("Informe a quantidade.");
        if (!"ajuste".equals(tipo) && qtd.signum() <= 0) throw ApiException.invalido("A quantidade deve ser maior que zero.");

        EstoqueItem item = itens.findByEmpresaIdAndCodigo(tenant, r.codigo())
                .orElseThrow(() -> ApiException.naoEncontrado("Item do estoque não encontrado."));
        BigDecimal anterior = item.getQuantidade() == null ? BigDecimal.ZERO : item.getQuantidade();
        BigDecimal novo = switch (tipo) {
            case "entrada" -> anterior.add(qtd);
            case "saida" -> anterior.subtract(qtd);
            default -> qtd;
        };
        if (novo.signum() < 0) throw ApiException.invalido("Saldo insuficiente: o item tem " + anterior.stripTrailingZeros().toPlainString() + " em estoque.");

        EstoqueMovimentacao m = new EstoqueMovimentacao();
        m.setEmpresaId(tenant);
        m.setEstoqueId(item.getId());
        m.setCodigo(item.getCodigo());
        m.setDescricao(item.getDescricao());
        m.setTipo(tipo);
        m.setQuantidade(qtd);
        m.setSaldoAnterior(anterior);
        m.setSaldoNovo(novo);
        m.setMotivo(r.motivo());
        m.setObservacoes(r.observacoes());
        m.setOrigem("manual");
        m.setUsuario(s.nome());
        m.setCriadoEm(LocalDateTime.now());
        if ("entrada".equals(tipo)) {
            BigDecimal custo = r.custoUnitario() == null ? null : Conv.decimal(r.custoUnitario(), "custo_unitario");
            m.setCustoUnitario(custo);
            m.setFornecedor(r.fornecedor());
        }
        EstoqueMovimentacao salva = movimentos.save(m);

        item.setQuantidade(novo);
        item.setAtualizadoEm(LocalDateTime.now());
        itens.update(item);
        auditor.registrar(s, "MOVIMENTAR", RECURSO, salva.getId(), tipo + " " + qtd + " de " + item.getCodigo());
    }
}
