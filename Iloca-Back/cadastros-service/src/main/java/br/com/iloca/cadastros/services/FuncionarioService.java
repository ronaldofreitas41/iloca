package br.com.iloca.cadastros.services;

import br.com.iloca.shared.util.Mascaras;
import br.com.iloca.cadastros.common.funcionario.Funcionario;
import br.com.iloca.cadastros.common.funcionario.FuncionarioRequestDTO;
import br.com.iloca.cadastros.common.funcionario.FuncionarioResponseDTO;
import br.com.iloca.cadastros.repositories.FuncionarioRepository;
import br.com.iloca.shared.crud.CrudService;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import jakarta.inject.Singleton;
import br.com.iloca.shared.util.Json;

@Singleton
public class FuncionarioService extends CrudService<Funcionario, Long, FuncionarioRequestDTO, FuncionarioResponseDTO> {

    private final Json json;

    public FuncionarioService(FuncionarioRepository repository, Auditor auditor, Json json) {
        super(repository, auditor, "funcionarios");
        this.json = json;
    }

    @Override
    protected Funcionario nova() {
        return new Funcionario();
    }

    @Override
    protected void aplicar(Funcionario entidade, FuncionarioRequestDTO r) {
        if (r.nome() != null) entidade.setNome(r.nome());
        if (r.cpf() != null) entidade.setCpf(Mascaras.cpf(r.cpf()));
        if (r.rg() != null) entidade.setRg(r.rg());
        if (r.cnh() != null) entidade.setCnh(r.cnh());
        if (r.cnhValidade() != null) entidade.setCnhValidade(Conv.data(r.cnhValidade(), "cnh_validade"));
        if (r.endereco() != null) entidade.setEndereco(r.endereco());
        if (r.cargo() != null) entidade.setCargo(r.cargo());
        if (r.telefone() != null) entidade.setTelefone(Mascaras.telefone(r.telefone()));
        if (r.nascimento() != null) entidade.setNascimento(Conv.data(r.nascimento(), "nascimento"));
        if (r.emergenciaNome() != null) entidade.setEmergenciaNome(r.emergenciaNome());
        if (r.emergenciaTel() != null) entidade.setEmergenciaTel(Mascaras.telefone(r.emergenciaTel()));
        if (r.cltNum() != null) entidade.setCltNum(r.cltNum());
        if (r.pis() != null) entidade.setPis(r.pis());
        if (r.admissao() != null) entidade.setAdmissao(Conv.data(r.admissao(), "admissao"));
        if (r.salario() != null) entidade.setSalario(Conv.decimal(r.salario(), "salario"));
        if (r.beneficio() != null) entidade.setBeneficio(Conv.decimal(r.beneficio(), "beneficio"));
        if (r.seguroValor() != null) entidade.setSeguroValor(Conv.decimal(r.seguroValor(), "seguro_valor"));
        if (r.seguroVig() != null) entidade.setSeguroVig(Conv.data(r.seguroVig(), "seguro_vig"));
        if (r.seguroSeguradora() != null) entidade.setSeguroSeguradora(r.seguroSeguradora());
        if (r.fotos() != null) entidade.setFotos(json.paraTexto(r.fotos()));
        if (r.arqs() != null) entidade.setArqs(json.paraTexto(r.arqs()));
        if (r.observacao() != null) entidade.setObservacao(r.observacao());
        if (r.criadoEm() != null) entidade.setCriadoEm(Conv.dataHora(r.criadoEm(), "criado_em"));
        if (r.atualizadoEm() != null) entidade.setAtualizadoEm(Conv.dataHora(r.atualizadoEm(), "atualizado_em"));
    }

    @Override
    protected FuncionarioResponseDTO responder(Funcionario entidade) {
        return new FuncionarioResponseDTO(entidade.getId(),
                entidade.getNome(),
                entidade.getCpf(),
                entidade.getRg(),
                entidade.getCnh(),
                entidade.getCnhValidade(),
                entidade.getEndereco(),
                entidade.getCargo(),
                entidade.getTelefone(),
                entidade.getNascimento(),
                entidade.getEmergenciaNome(),
                entidade.getEmergenciaTel(),
                entidade.getCltNum(),
                entidade.getPis(),
                entidade.getAdmissao(),
                entidade.getSalario(),
                entidade.getBeneficio(),
                entidade.getSeguroValor(),
                entidade.getSeguroVig(),
                entidade.getSeguroSeguradora(),
                json.paraObjeto(entidade.getFotos()),
                json.paraObjeto(entidade.getArqs()),
                entidade.getObservacao(),
                entidade.getCriadoEm(),
                entidade.getAtualizadoEm());
    }

    @Override
    protected Long idDe(Funcionario entidade) {
        return entidade.getId();
    }

    @Override
    protected String resumo(Funcionario entidade) {
        return "Funcionario " + entidade.getId() + " - " + entidade.getNome();
    }

    @Override
    protected void antesDeCriar(Funcionario entidade, FuncionarioRequestDTO r, Sessao sessao) {
        if (entidade.getNome() == null || entidade.getNome().isBlank()) throw ApiException.invalido("Informe o campo nome.");

    }
}
