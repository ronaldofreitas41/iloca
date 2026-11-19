package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.nfitem.NfItem;
import br.com.iloca.operacao.common.nfitem.NfItemRequestDTO;
import br.com.iloca.operacao.common.nfitem.NfItemResponseDTO;
import br.com.iloca.operacao.repositories.NfItemRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Ids;
import br.com.iloca.operacao.repositories.NfRepository;

@Singleton
public class NfItemService extends CrudService<NfItem, String, NfItemRequestDTO, NfItemResponseDTO> {

    private final NfRepository repoNf;

    public NfItemService(NfItemRepository repository, Auditor auditor, NfRepository repoNf) {
        super(repository, auditor, "nf_e");
        this.repoNf = repoNf;
    }

    @Override
    protected NfItem nova() {
        return new NfItem();
    }

    @Override
    protected void aplicar(NfItem entidade, NfItemRequestDTO r) {
        if (r.notaFiscalId() != null) entidade.setNotaFiscalId(r.notaFiscalId());
        if (r.descicao() != null) entidade.setDescicao(r.descicao());
        if (r.quantidade() != null) entidade.setQuantidade(Conv.inteiro(r.quantidade(), "quantidade"));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
    }

    @Override
    protected NfItemResponseDTO responder(NfItem entidade) {
        return new NfItemResponseDTO(entidade.getId(),
                entidade.getNotaFiscalId(),
                entidade.getDescicao(),
                entidade.getQuantidade(),
                entidade.getValor());
    }

    @Override
    protected String idDe(NfItem entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(NfItem entidade, NfItemRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getNotaFiscalId() == null || entidade.getNotaFiscalId().isBlank()) throw ApiException.invalido("Informe o campo nota_fiscal_id.");
        if (entidade.getDescicao() == null || entidade.getDescicao().isBlank()) throw ApiException.invalido("Informe o campo descicao.");
        if (entidade.getNotaFiscalId() != null) {
            repoNf.findByIdAndEmpresaId(entidade.getNotaFiscalId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: nota_fiscal_id."));
        }
    }

    @Override
    protected void antesDeAtualizar(NfItem entidade, NfItemRequestDTO r, Sessao sessao) {
        if (entidade.getNotaFiscalId() != null) {
            repoNf.findByIdAndEmpresaId(entidade.getNotaFiscalId(), entidade.getEmpresaId())
                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: nota_fiscal_id."));
        }
    }
}
