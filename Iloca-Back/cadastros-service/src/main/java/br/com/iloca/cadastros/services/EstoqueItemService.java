package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.estoqueitem.EstoqueItem;
import br.com.iloca.cadastros.common.estoqueitem.EstoqueItemRequestDTO;
import br.com.iloca.cadastros.common.estoqueitem.EstoqueItemResponseDTO;
import br.com.iloca.cadastros.repositories.EstoqueItemRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class EstoqueItemService extends CrudService<EstoqueItem, Long, EstoqueItemRequestDTO, EstoqueItemResponseDTO> {


    public EstoqueItemService(EstoqueItemRepository repository, Auditor auditor) {
        super(repository, auditor, "estoque");

    }

    @Override
    protected EstoqueItem nova() {
        return new EstoqueItem();
    }

    @Override
    protected void aplicar(EstoqueItem entidade, EstoqueItemRequestDTO r) {
        if (r.codigo() != null) entidade.setCodigo(r.codigo());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.categoria() != null) entidade.setCategoria(r.categoria());
        if (r.unidade() != null) entidade.setUnidade(r.unidade());
        if (entidade.getId() == null && r.quantidade() != null) entidade.setQuantidade(Conv.decimal(r.quantidade(), "quantidade"));
        if (r.estoqueMinimo() != null) entidade.setEstoqueMinimo(Conv.decimal(r.estoqueMinimo(), "estoque_minimo"));
        if (r.custoUnitario() != null) entidade.setCustoUnitario(Conv.decimal(r.custoUnitario(), "custo_unitario"));
        if (r.localizacao() != null) entidade.setLocalizacao(r.localizacao());
        if (r.ativo() != null) entidade.setAtivo(Conv.bool(r.ativo()));
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
        if (r.tabelaVenda() != null) entidade.setTabelaVenda(r.tabelaVenda());
        if (r.margem() != null) entidade.setMargem(r.margem());
        if (r.nfNum() != null) entidade.setNfNum(r.nfNum());
        if (r.finalidade() != null) entidade.setFinalidade(r.finalidade());
    }

    @Override
    protected EstoqueItemResponseDTO responder(EstoqueItem entidade) {
        return new EstoqueItemResponseDTO(entidade.getId(),
                entidade.getCodigo(),
                entidade.getDescricao(),
                entidade.getCategoria(),
                entidade.getUnidade(),
                entidade.getQuantidade(),
                entidade.getEstoqueMinimo(),
                entidade.getCustoUnitario(),
                entidade.getLocalizacao(),
                entidade.getAtivo(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                entidade.getTabelaVenda(),
                entidade.getMargem(),
                entidade.getNfNum(),
                entidade.getFinalidade());
    }

    @Override
    protected Long idDe(EstoqueItem entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(EstoqueItem entidade) {
        return "EstoqueItem " + entidade.getId() + " - " + entidade.getDescricao();
    }

    @Override
    protected void antesDeCriar(EstoqueItem entidade, EstoqueItemRequestDTO r, Sessao sessao) {


    }
}
