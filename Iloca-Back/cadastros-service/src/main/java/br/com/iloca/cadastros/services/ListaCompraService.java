package br.com.iloca.cadastros.services;

import br.com.iloca.cadastros.common.listacompra.ListaCompra;
import br.com.iloca.cadastros.common.listacompra.ListaCompraRequestDTO;
import br.com.iloca.cadastros.common.listacompra.ListaCompraResponseDTO;
import br.com.iloca.cadastros.repositories.ListaCompraRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Singleton
public class ListaCompraService extends CrudService<ListaCompra, Long, ListaCompraRequestDTO, ListaCompraResponseDTO> {

    private final ListaCompraRepository repository;
    private final Auditor auditor;

    public ListaCompraService(ListaCompraRepository repository, Auditor auditor) {
        super(repository, auditor, "lista_compras");
        this.repository = repository;
        this.auditor = auditor;
    }

    @Override
    protected ListaCompra nova() {
        return new ListaCompra();
    }

    @Override
    protected void aplicar(ListaCompra e, ListaCompraRequestDTO r) {
        if (r.quantidade() != null) e.setQuantidade(Conv.decimal(r.quantidade(), "quantidade"));
        if (r.descricao() != null) e.setDescricao(r.descricao().trim());
        if (r.data() != null) e.setData(Conv.data(r.data(), "data"));
        if (r.fornecedor() != null) e.setFornecedor(r.fornecedor().trim());
        if (r.vendedor() != null) e.setVendedor(r.vendedor().trim());
        if (r.telefone() != null) e.setTelefone(r.telefone().trim());
    }

    @Override
    protected ListaCompraResponseDTO responder(ListaCompra e) {
        return new ListaCompraResponseDTO(e.getId(), e.getQuantidade(), e.getDescricao(), e.getData(), e.getFornecedor(), e.getVendedor(), e.getTelefone(), e.getStatus(),
                e.getCompradoEm(), e.getCompradoPor(), e.getCriadoPor(), e.getCriadoEm());
    }

    @Override
    protected Long idDe(ListaCompra e) {
        return e.getId();
    }

    @Override
    protected String resumo(ListaCompra e) {
        return "ListaCompra " + e.getId() + " - " + e.getDescricao();
    }

    @Override
    protected void antesDeCriar(ListaCompra e, ListaCompraRequestDTO r, Sessao sessao) {
        if (e.getDescricao() == null || e.getDescricao().isBlank()) throw ApiException.invalido("Informe a descrição do item.");
        if (e.getQuantidade() == null || e.getQuantidade().compareTo(BigDecimal.ZERO) <= 0) throw ApiException.invalido("Informe a quantidade.");
        if (e.getData() == null) e.setData(LocalDate.now());
        e.setStatus("pendente");
        e.setCriadoPor(sessao.nome());
    }

    @Override
    protected void antesDeAtualizar(ListaCompra e, ListaCompraRequestDTO r, Sessao sessao) {
        if (e.getDescricao() == null || e.getDescricao().isBlank()) throw ApiException.invalido("Informe a descrição do item.");
    }

    /** Marca o item como comprado ("compra realizada"); desfazer devolve para pendente. */
    @Transactional
    public ListaCompraResponseDTO marcarComprada(Sessao s, Long id, boolean desfazer) {
        Long tenant = s.exigir("lista_compras", Acao.EDITAR);
        ListaCompra e = carregar(tenant, id);
        if (desfazer) {
            e.setStatus("pendente");
            e.setCompradoEm(null);
            e.setCompradoPor(null);
        } else {
            e.setStatus("comprada");
            e.setCompradoEm(LocalDateTime.now());
            e.setCompradoPor(s.nome());
        }
        ListaCompra salva = repository.update(e);
        auditor.registrar(s, desfazer ? "REABRIR" : "COMPRAR", "lista_compras", salva.getId(), resumo(salva));
        return responder(salva);
    }
}
