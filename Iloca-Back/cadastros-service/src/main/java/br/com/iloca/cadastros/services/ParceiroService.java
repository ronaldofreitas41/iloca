package br.com.iloca.cadastros.services;

import java.util.List;
import io.micronaut.transaction.annotation.Transactional;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.cadastros.common.parceiro.Parceiro;
import br.com.iloca.cadastros.common.parceiro.ParceiroRequestDTO;
import br.com.iloca.cadastros.common.parceiro.ParceiroResponseDTO;
import br.com.iloca.cadastros.repositories.ParceiroRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;

@Singleton
public class ParceiroService extends CrudService<Parceiro, Long, ParceiroRequestDTO, ParceiroResponseDTO> {


    public ParceiroService(ParceiroRepository repository, Auditor auditor) {
        super(repository, auditor, "parceiros");

    }

    // Parceiros e fornecedores são o mesmo cadastro (tipo_cadastro), mas funções diferentes do plano.

    /** Mesma regra do front: sem tipo (cadastro antigo) conta como parceiro. */
    private static FuncaoPlano funcaoDo(String tipoCadastro) {
        return tipoCadastro != null && "fornecedor".equalsIgnoreCase(tipoCadastro.trim()) ? FuncaoPlano.FORNECEDORES : FuncaoPlano.PARCEIROS;
    }

    @Override
    @Transactional
    public List<ParceiroResponseDTO> listar(Sessao sessao) {
        return super.listar(sessao).stream().filter(p -> sessao.temFuncao(funcaoDo(p.tipoCadastro()))).toList();
    }

    @Override
    @Transactional
    public ParceiroResponseDTO buscar(Sessao sessao, Long id) {
        ParceiroResponseDTO p = super.buscar(sessao, id);
        sessao.exigirFuncao(funcaoDo(p.tipoCadastro()));
        return p;
    }

    /** Confere o tipo gravado antes da alteração; o novo tipo é conferido em antesDeAtualizar. */
    @Override
    @Transactional
    public ParceiroResponseDTO atualizar(Sessao sessao, Long id, ParceiroRequestDTO r) {
        sessao.exigirFuncao(funcaoDo(carregar(sessao.exigir(recurso(), Acao.EDITAR), id).getTipoCadastro()));
        return super.atualizar(sessao, id, r);
    }

    @Override
    protected void antesDeAtualizar(Parceiro entidade, ParceiroRequestDTO r, Sessao sessao) {
        sessao.exigirFuncao(funcaoDo(entidade.getTipoCadastro()));
    }

    @Override
    protected void antesDeExcluir(Parceiro entidade, Sessao sessao) {
        sessao.exigirFuncao(funcaoDo(entidade.getTipoCadastro()));
    }

    @Override
    protected Parceiro nova() {
        return new Parceiro();
    }

    @Override
    protected void aplicar(Parceiro entidade, ParceiroRequestDTO r) {
        if (r.banco() != null) entidade.setBanco(r.banco());
        if (r.agencia() != null) entidade.setAgencia(r.agencia());
        if (r.conta() != null) entidade.setConta(r.conta());
        if (r.tipoConta() != null) entidade.setTipoConta(r.tipoConta());
        if (r.titular() != null) entidade.setTitular(r.titular());
        if (r.documentoTitular() != null) entidade.setDocumentoTitular(Mascaras.cpfCnpj(r.documentoTitular()));
        if (r.tipoCadastro() != null) entidade.setTipoCadastro(r.tipoCadastro());
        if (r.nome() != null) entidade.setNome(r.nome());
        if (r.cnpj() != null) entidade.setCnpj(Mascaras.cpfCnpj(r.cnpj()));
        if (r.email() != null) entidade.setEmail(r.email());
        if (r.telefone() != null) entidade.setTelefone(Mascaras.telefone(r.telefone()));
        if (r.endereco() != null) entidade.setEndereco(r.endereco());
        if (r.cidade() != null) entidade.setCidade(r.cidade());
        if (r.estado() != null) entidade.setEstado(r.estado());
        if (r.cep() != null) entidade.setCep(r.cep());
        if (r.observacoes() != null) entidade.setObservacoes(r.observacoes());
        if (r.pix() != null) entidade.setPix(r.pix());
        if (r.formasCompra() != null) entidade.setFormasCompra(r.formasCompra());
        // texto vazio volta para "não informado"
        if (r.empresaCadastrada() != null) entidade.setEmpresaCadastrada(String.valueOf(r.empresaCadastrada()).isBlank() ? null : br.com.iloca.shared.util.Conv.bool(r.empresaCadastrada()));
    }

    @Override
    protected ParceiroResponseDTO responder(Parceiro entidade) {
        return new ParceiroResponseDTO(entidade.getId(),
                entidade.getBanco(),
                entidade.getAgencia(),
                entidade.getConta(),
                entidade.getTipoConta(),
                entidade.getTitular(),
                entidade.getDocumentoTitular(),
                entidade.getTipoCadastro(),
                entidade.getNome(),
                entidade.getCnpj(),
                entidade.getEmail(),
                entidade.getTelefone(),
                entidade.getEndereco(),
                entidade.getCidade(),
                entidade.getEstado(),
                entidade.getCep(),
                entidade.getObservacoes(),
                entidade.getPix(),
                entidade.getFormasCompra(),
                entidade.getEmpresaCadastrada());
    }

    @Override
    protected Long idDe(Parceiro entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Parceiro entidade) {
        return "Parceiro " + entidade.getId() + " - " + entidade.getNome();
    }

    @Override
    protected void antesDeCriar(Parceiro entidade, ParceiroRequestDTO r, Sessao sessao) {
        sessao.exigirFuncao(funcaoDo(entidade.getTipoCadastro()));
        if (entidade.getNome() == null || entidade.getNome().isBlank()) throw ApiException.invalido("Informe o campo nome.");
        if (entidade.getCnpj() == null || entidade.getCnpj().isBlank()) throw ApiException.invalido("Informe o campo cnpj.");

    }
}
