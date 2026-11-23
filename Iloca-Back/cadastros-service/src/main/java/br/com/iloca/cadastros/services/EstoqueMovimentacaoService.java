package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacao;
import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacaoRequestDTO;
import br.com.iloca.cadastros.common.estoquemovimentacao.EstoqueMovimentacaoResponseDTO;
import br.com.iloca.cadastros.repositories.EstoqueMovimentacaoRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.cadastros.repositories.EstoqueItemRepository;

@Singleton
public class EstoqueMovimentacaoService extends CrudService<EstoqueMovimentacao, Long, EstoqueMovimentacaoRequestDTO, EstoqueMovimentacaoResponseDTO> {

    private final EstoqueItemRepository repoEstoqueItem;

    public EstoqueMovimentacaoService(EstoqueMovimentacaoRepository repository, Auditor auditor, EstoqueItemRepository repoEstoqueItem) {
        super(repository, auditor, "estoque");
        this.repoEstoqueItem = repoEstoqueItem;
    }

    @Override
    protected EstoqueMovimentacao nova() {
        return new EstoqueMovimentacao();
    }

    @Override
    protected void aplicar(EstoqueMovimentacao entidade, EstoqueMovimentacaoRequestDTO r) {
        if (r.estoqueId() != null) entidade.setEstoqueId(Conv.longo(r.estoqueId(), "estoque_id"));
        if (r.codigo() != null) entidade.setCodigo(r.codigo());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.quantidade() != null) entidade.setQuantidade(Conv.decimal(r.quantidade(), "quantidade"));
        if (r.saldoAnterior() != null) entidade.setSaldoAnterior(Conv.decimal(r.saldoAnterior(), "saldo_anterior"));
        if (r.saldoNovo() != null) entidade.setSaldoNovo(Conv.decimal(r.saldoNovo(), "saldo_novo"));
        if (r.motivo() != null) entidade.setMotivo(r.motivo());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.origem() != null) entidade.setOrigem(r.origem());
        if (r.usuario() != null) entidade.setUsuario(r.usuario());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.custoUnitario() != null) entidade.setCustoUnitario(Conv.decimal(r.custoUnitario(), "custo_unitario"));
        if (r.fornecedor() != null) entidade.setFornecedor(r.fornecedor());
    }

    @Override
    protected EstoqueMovimentacaoResponseDTO responder(EstoqueMovimentacao entidade) {
        return new EstoqueMovimentacaoResponseDTO(entidade.getId(),
                entidade.getEstoqueId(),
                entidade.getCodigo(),
                entidade.getDescricao(),
                entidade.getTipo(),
                entidade.getQuantidade(),
                entidade.getSaldoAnterior(),
                entidade.getSaldoNovo(),
                entidade.getMotivo(),
                entidade.getObservacoes(),
                entidade.getOrigem(),
                entidade.getUsuario(),
                entidade.getCriadoEm(),
                entidade.getCustoUnitario(),
                entidade.getFornecedor());
    }

    @Override
    protected Long idDe(EstoqueMovimentacao entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(EstoqueMovimentacao entidade) {
        return "EstoqueMovimentacao " + entidade.getId() + " - " + entidade.getDescricao();
    }

    @Override
    protected void antesDeCriar(EstoqueMovimentacao entidade, EstoqueMovimentacaoRequestDTO r, Sessao sessao) {
        if (entidade.getEstoqueId() == null) throw ApiException.invalido("Informe o campo estoque_id.");
        if (entidade.getTipo() == null || entidade.getTipo().isBlank()) throw ApiException.invalido("Informe o campo tipo.");
        if (entidade.getQuantidade() == null) throw ApiException.invalido("Informe o campo quantidade.");
        if (entidade.getSaldoAnterior() == null) throw ApiException.invalido("Informe o campo saldo_anterior.");
        if (entidade.getSaldoNovo() == null) throw ApiException.invalido("Informe o campo saldo_novo.");
        if (entidade.getEstoqueId() != null) {
            repoEstoqueItem.findByIdAndEmpresaId(entidade.getEstoqueId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: estoque_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(EstoqueMovimentacao entidade, EstoqueMovimentacaoRequestDTO r, Sessao sessao) {
        if (entidade.getEstoqueId() != null) {
            repoEstoqueItem.findByIdAndEmpresaId(entidade.getEstoqueId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: estoque_id."));
        }
    }
}
