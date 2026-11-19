package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.vendaitem.VendaItem;
import br.com.iloca.operacao.common.vendaitem.VendaItemRequestDTO;
import br.com.iloca.operacao.common.vendaitem.VendaItemResponseDTO;
import br.com.iloca.operacao.repositories.VendaItemRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Ids;
import br.com.iloca.operacao.repositories.VendaRepository;

@Singleton
public class VendaItemService extends CrudService<VendaItem, String, VendaItemRequestDTO, VendaItemResponseDTO> {

    private final VendaRepository repoVenda;

    public VendaItemService(VendaItemRepository repository, Auditor auditor, VendaRepository repoVenda) {
        super(repository, auditor, "venda_avaria");
        this.repoVenda = repoVenda;
    }

    @Override
    protected VendaItem nova() {
        return new VendaItem();
    }

    @Override
    protected void aplicar(VendaItem entidade, VendaItemRequestDTO r) {
        if (r.vendaId() != null) entidade.setVendaId(r.vendaId());
        if (r.descricao() != null) entidade.setDescricao(r.descricao());
        if (r.quantidade() != null) entidade.setQuantidade(Conv.decimal(r.quantidade(), "quantidade"));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.tipo() != null) entidade.setTipo(r.tipo());
        if (r.fonte() != null) entidade.setFonte(r.fonte());
    }

    @Override
    protected VendaItemResponseDTO responder(VendaItem entidade) {
        return new VendaItemResponseDTO(entidade.getId(),
                entidade.getVendaId(),
                entidade.getDescricao(),
                entidade.getQuantidade(),
                entidade.getValor(),
                entidade.getTipo(),
                entidade.getFonte());
    }

    @Override
    protected String idDe(VendaItem entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(VendaItem entidade) {
        return "VendaItem " + entidade.getId() + " - " + entidade.getDescricao();
    }

    @Override
    protected void antesDeCriar(VendaItem entidade, VendaItemRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getVendaId() == null || entidade.getVendaId().isBlank()) throw ApiException.invalido("Informe o campo venda_id.");
        if (entidade.getVendaId() != null) {
            repoVenda.findByIdAndEmpresaId(entidade.getVendaId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: venda_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(VendaItem entidade, VendaItemRequestDTO r, Sessao sessao) {
        if (entidade.getVendaId() != null) {
            repoVenda.findByIdAndEmpresaId(entidade.getVendaId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: venda_id."));
        }
    }
}
