package br.com.iloca.cadastros.services;

import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.cadastros.common.cliente.Cliente;
import br.com.iloca.cadastros.common.cliente.ClienteRequestDTO;
import br.com.iloca.cadastros.common.cliente.ClienteResponseDTO;
import br.com.iloca.cadastros.repositories.ClienteRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class ClienteService extends CrudService<Cliente, Long, ClienteRequestDTO, ClienteResponseDTO> {


    public ClienteService(ClienteRepository repository, Auditor auditor) {
        super(repository, auditor, "clientes");

    }

    @Override
    protected Cliente nova() {
        return new Cliente();
    }

    @Override
    protected void aplicar(Cliente entidade, ClienteRequestDTO r) {
        if (r.nome() != null) entidade.setNome(r.nome());
        if (r.cpfCnpj() != null) entidade.setCpfCnpj(Mascaras.cpfCnpj(r.cpfCnpj()));
        if (r.email() != null) entidade.setEmail(r.email());
        if (r.telefone() != null) entidade.setTelefone(Mascaras.telefone(r.telefone()));
        if (r.endereco() != null) entidade.setEndereco(r.endereco());
        if (r.cidade() != null) entidade.setCidade(r.cidade());
        if (r.estado() != null) entidade.setEstado(r.estado());
        if (r.cep() != null) entidade.setCep(r.cep());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
        if (r.obra() != null) entidade.setObra(r.obra());
    }

    @Override
    protected ClienteResponseDTO responder(Cliente entidade) {
        return new ClienteResponseDTO(entidade.getId(),
                entidade.getNome(),
                entidade.getCpfCnpj(),
                entidade.getEmail(),
                entidade.getTelefone(),
                entidade.getEndereco(),
                entidade.getCidade(),
                entidade.getEstado(),
                entidade.getCep(),
                entidade.getObservacoes(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm(),
                entidade.getObra());
    }

    @Override
    protected Long idDe(Cliente entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Cliente entidade) {
        return "Cliente " + entidade.getId() + " - " + entidade.getNome();
    }

    @Override
    protected void antesDeCriar(Cliente entidade, ClienteRequestDTO r, Sessao sessao) {
        if (entidade.getNome() == null || entidade.getNome().isBlank()) throw ApiException.invalido("Informe o campo nome.");

    }
}
