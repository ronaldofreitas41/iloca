package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.estoqueitem.EstoqueItem;
import br.com.iloca.cadastros.common.estoqueitem.EstoqueItemRequestDTO;
import br.com.iloca.cadastros.common.estoqueitem.EstoqueItemResponseDTO;
import br.com.iloca.cadastros.repositories.EstoqueItemRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.sequence.SequenciaService;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class EstoqueItemService extends CrudService<EstoqueItem, Long, EstoqueItemRequestDTO, EstoqueItemResponseDTO> {
    private final EstoqueItemRepository repository;
    private final SequenciaService sequencias;

    public EstoqueItemService(EstoqueItemRepository repository, Auditor auditor, SequenciaService sequencias) {
        super(repository, auditor, "estoque");
        this.repository = repository;
        this.sequencias = sequencias;
    }

    @Override
    protected EstoqueItem nova() {
        return new EstoqueItem();
    }

    @Override
    protected void aplicar(EstoqueItem entidade, EstoqueItemRequestDTO r) {
        // código em branco não apaga o que o item já tem
        if (r.codigo() != null && !r.codigo().isBlank()) entidade.setCodigo(r.codigo().trim());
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
        garantirCodigo(entidade);
    }

    @Override
    protected void antesDeAtualizar(EstoqueItem entidade, EstoqueItemRequestDTO r, Sessao sessao) {
        garantirCodigo(entidade);
    }

    /** A movimentação identifica o item pelo código: sem um informado, o sistema gera (sem repetir os já usados). */
    private void garantirCodigo(EstoqueItem entidade) {
        if (entidade.getCodigo() != null && !entidade.getCodigo().isBlank()) return;
        String codigo;
        do {
            codigo = sequencias.proximo(entidade.getEmpresaId(), "EST");
        } while (repository.findByEmpresaIdAndCodigo(entidade.getEmpresaId(), codigo).isPresent());
        entidade.setCodigo(codigo);
    }
}
