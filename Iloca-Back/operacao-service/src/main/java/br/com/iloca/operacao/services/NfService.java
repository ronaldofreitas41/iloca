package br.com.iloca.operacao.services;

import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.operacao.common.nf.Nf;
import br.com.iloca.operacao.common.nf.NfRequestDTO;
import br.com.iloca.operacao.common.nf.NfResponseDTO;
import br.com.iloca.operacao.repositories.NfRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Ids;

@Singleton
public class NfService extends CrudService<Nf, String, NfRequestDTO, NfResponseDTO> {


    public NfService(NfRepository repository, Auditor auditor) {
        super(repository, auditor, "nf_e");

    }

    @Override
    protected Nf nova() {
        return new Nf();
    }

    @Override
    protected void aplicar(Nf entidade, NfRequestDTO r) {
        if (r.numeroNf() != null) entidade.setNumeroNf(r.numeroNf());
        if (r.dataEmissao() != null) entidade.setDataEmissao(Conv.data(r.dataEmissao(), "data_emissao"));
        if (r.fornecedor() != null) entidade.setFornecedor(r.fornecedor());
        if (r.cnpj() != null) entidade.setCnpj(Mascaras.cpfCnpj(r.cnpj()));
        if (r.valor() != null) entidade.setValor(Conv.decimal(r.valor(), "valor"));
        if (r.vencimento() != null) entidade.setVencimento(Conv.data(r.vencimento(), "vencimento"));
        if (r.contasPagar() != null) entidade.setContasPagar(Conv.bool(r.contasPagar()));
        if (r.status() != null) entidade.setStatus(r.status());
        if (r.observacao() != null) entidade.setObservacao(r.observacao());
        if (r.createdAt() != null) entidade.setCreatedAt(Conv.dataHora(r.createdAt(), "created_at"));
    }

    @Override
    protected NfResponseDTO responder(Nf entidade) {
        return new NfResponseDTO(entidade.getId(),
                entidade.getNumeroNf(),
                entidade.getDataEmissao(),
                entidade.getFornecedor(),
                entidade.getCnpj(),
                entidade.getValor(),
                entidade.getVencimento(),
                entidade.getContasPagar(),
                entidade.getStatus(),
                entidade.getObservacao(),
                entidade.getCreatedAt());
    }

    @Override
    protected String idDe(Nf entidade) {
        return entidade.getId();
    }

    @Override
    protected void antesDeCriar(Nf entidade, NfRequestDTO r, Sessao sessao) {
        entidade.setId(Ids.novo());
        if (entidade.getNumeroNf() == null || entidade.getNumeroNf().isBlank()) throw ApiException.invalido("Informe o campo numero_nf.");
        if (entidade.getDataEmissao() == null) throw ApiException.invalido("Informe o campo data_emissao.");
        if (entidade.getFornecedor() == null || entidade.getFornecedor().isBlank()) throw ApiException.invalido("Informe o campo fornecedor.");
        if (entidade.getCnpj() == null || entidade.getCnpj().isBlank()) throw ApiException.invalido("Informe o campo cnpj.");

    }
}
