package br.com.iloca.iam.services;

import br.com.iloca.iam.common.empresa.Empresa;
import br.com.iloca.iam.common.empresa.EmpresaRequestDTO;
import br.com.iloca.iam.common.empresa.PlanoPersonalizado;
import br.com.iloca.iam.common.empresa.PlanoRequestDTO;
import br.com.iloca.iam.common.empresa.PlanosCatalogoDTO;
import br.com.iloca.iam.repositories.EmpresaRepository;
import br.com.iloca.iam.repositories.PlanoPersonalizadoRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.shared.security.PlanoAssinatura;
import br.com.iloca.shared.util.Json;
import jakarta.inject.Singleton;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Plano da empresa: o que ele libera e os ajustes que o SUPER_ADMIN fez sobre o padrão. */
@Singleton
public class PlanoService {

    private static final int NOME_MAX = 60;

    private final Json json;
    private final PlanoPersonalizadoRepository personalizados;
    private final EmpresaRepository empresas;

    public PlanoService(Json json, PlanoPersonalizadoRepository personalizados, EmpresaRepository empresas) {
        this.json = json;
        this.personalizados = personalizados;
        this.empresas = empresas;
    }

    /** O que interessa de um plano, seja de tabela ou personalizado. */
    private record Plano(String id, String nome, List<String> funcoes) {}

    private Optional<Plano> buscar(String id) {
        return personalizado(id).map(p -> new Plano(p.codigo(), p.getNome(), funcoesDe(p.getFuncoes())))
                .or(() -> PlanoAssinatura.de(id).map(p -> new Plano(p.id(), p.rotulo(), p.funcoes())));
    }

    private Optional<PlanoPersonalizado> personalizado(String id) {
        if (id == null || !id.matches(PlanoPersonalizado.PREFIXO + "\\d{1,18}")) return Optional.empty();
        return personalizados.findById(Long.valueOf(id.substring(PlanoPersonalizado.PREFIXO.length())));
    }

    private List<String> funcoesDe(String texto) {
        return json.paraObjeto(texto) instanceof List<?> lista ? lista.stream().map(String::valueOf).toList() : List.of();
    }

    /** Planos de tabela seguidos dos personalizados, e as funções que existem. */
    PlanosCatalogoDTO catalogo() {
        List<PlanosCatalogoDTO.Plano> planos = new ArrayList<>();
        for (PlanoAssinatura p : PlanoAssinatura.values()) {
            planos.add(new PlanosCatalogoDTO.Plano(p.id(), p.rotulo(), p.usuariosInclusos(), p.funcoes(), false, empresas.countByPlano(p.id())));
        }
        personalizados.findAllOrderByNome().forEach(p -> planos.add(responder(p)));
        return new PlanosCatalogoDTO(planos, Arrays.stream(FuncaoPlano.values())
                .map(f -> new PlanosCatalogoDTO.Funcao(f.id(), f.rotulo(), f.grupo(), f.disponivel())).toList());
    }

    private PlanosCatalogoDTO.Plano responder(PlanoPersonalizado p) {
        return new PlanosCatalogoDTO.Plano(p.codigo(), p.getNome(), p.getUsuariosInclusos(), funcoesDe(p.getFuncoes()), true,
                empresas.countByPlano(p.codigo()));
    }

    PlanosCatalogoDTO.Plano criar(PlanoRequestDTO r) {
        PlanoPersonalizado p = new PlanoPersonalizado();
        preencher(p, r);
        return responder(personalizados.save(p));
    }

    /** Vale para todas as empresas do plano, menos as que têm funções ajustadas uma a uma. */
    PlanosCatalogoDTO.Plano atualizar(String id, PlanoRequestDTO r) {
        PlanoPersonalizado p = exigirPersonalizado(id);
        preencher(p, r);
        return responder(personalizados.update(p));
    }

    /** Devolve o nome do plano excluído. */
    String excluir(String id) {
        PlanoPersonalizado p = exigirPersonalizado(id);
        long emUso = empresas.countByPlano(p.codigo());
        if (emUso > 0) throw ApiException.conflito("Este plano está em uso por " + emUso + " empresa(s). Troque o plano delas antes de excluir.");
        personalizados.deleteById(p.getId());
        return p.getNome();
    }

    private PlanoPersonalizado exigirPersonalizado(String id) {
        if (PlanoAssinatura.de(id).isPresent()) throw ApiException.conflito("Os planos padrão não podem ser alterados. Duplique-o para criar um personalizado.");
        return personalizado(id).orElseThrow(() -> ApiException.naoEncontrado("Plano não encontrado."));
    }

    private void preencher(PlanoPersonalizado p, PlanoRequestDTO r) {
        String nome = r.nome() == null ? "" : r.nome().trim();
        if (nome.isEmpty()) throw ApiException.invalido("Informe o nome do plano.");
        if (nome.length() > NOME_MAX) throw ApiException.invalido("O nome do plano deve ter no máximo " + NOME_MAX + " caracteres.");
        boolean repetido = Arrays.stream(PlanoAssinatura.values()).anyMatch(x -> x.rotulo().equalsIgnoreCase(nome))
                || personalizados.findAllOrderByNome().stream().anyMatch(x -> x.getNome().equalsIgnoreCase(nome) && !x.getId().equals(p.getId()));
        if (repetido) throw ApiException.conflito("Já existe um plano com este nome.");
        if (r.usuariosInclusos() != null && r.usuariosInclusos() < 1) throw ApiException.invalido("A quantidade de usuários deve ser ao menos 1.");
        if (r.funcoes() == null || r.funcoes().isEmpty()) throw ApiException.invalido("Libere ao menos uma função no plano.");
        p.setNome(nome);
        p.setUsuariosInclusos(r.usuariosInclusos());
        p.setFuncoes(json.paraTexto(validas(r.funcoes())));
    }

    /** Confere os ids e devolve na ordem do catálogo, sem repetição. */
    private static List<String> validas(List<String> funcoes) {
        Set<String> pedidas = new HashSet<>(funcoes);
        if (!FuncaoPlano.ids().containsAll(pedidas)) throw ApiException.invalido("Função de plano desconhecida.");
        return FuncaoPlano.ids().stream().filter(pedidas::contains).toList();
    }

    /** Ids das funções liberadas para a empresa. */
    public List<String> liberadas(Empresa e) {
        if (e.getPlano() == null) return PlanoAssinatura.TESTE_GRATIS.funcoes(); // tudo, menos as funções extras
        if (e.getPlanoFuncoes() != null) return funcoesDe(e.getPlanoFuncoes());
        // plano gravado que não existe mais: não libera nada, em vez de liberar tudo
        return buscar(e.getPlano()).map(Plano::funcoes).orElse(List.of());
    }

    public List<String> bloqueios(Empresa e) {
        Set<String> liberadas = new HashSet<>(liberadas(e));
        return FuncaoPlano.ids().stream().filter(id -> !liberadas.contains(id)).toList();
    }

    /** Plano ausente mantém o atual; vazio remove (acesso a tudo). Trocar o plano descarta os ajustes do anterior. */
    void aplicar(Empresa e, EmpresaRequestDTO r) {
        if (r.plano() == null) {
            if (r.planoFuncoes() != null) throw ApiException.invalido("Informe o plano junto com as funções liberadas.");
            return;
        }
        if (r.plano().isBlank()) {
            e.setPlano(null);
            e.setPlanoFuncoes(null);
            return;
        }
        Plano plano = buscar(r.plano().trim()).orElseThrow(() -> ApiException.invalido("Plano inválido."));
        boolean trocou = !plano.id().equals(e.getPlano());
        e.setPlano(plano.id());
        if (r.planoFuncoes() == null) {
            if (trocou) e.setPlanoFuncoes(null);
            return;
        }
        List<String> pedidas = validas(r.planoFuncoes());
        // igual ao padrão não é ajuste: a empresa continua acompanhando o plano se ele mudar
        e.setPlanoFuncoes(new HashSet<>(pedidas).equals(new HashSet<>(plano.funcoes())) ? null : json.paraTexto(pedidas));
    }

    /** Texto para a auditoria. */
    String descrever(Empresa e) {
        String nome = buscar(e.getPlano()).map(Plano::nome).orElse("sem plano");
        return e.getPlanoFuncoes() == null ? nome : nome + " ajustado (" + String.join(", ", liberadas(e)) + ")";
    }
}
