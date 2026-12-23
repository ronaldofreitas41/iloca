package br.com.iloca.iam.services;

import br.com.iloca.iam.common.empresa.Empresa;
import br.com.iloca.iam.common.empresa.EmpresaRequestDTO;
import br.com.iloca.iam.common.empresa.PlanoPersonalizado;
import br.com.iloca.iam.common.empresa.PlanoRequestDTO;
import br.com.iloca.iam.repositories.EmpresaRepository;
import br.com.iloca.iam.repositories.PlanoPersonalizadoRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.shared.security.PlanoAssinatura;
import br.com.iloca.shared.util.Json;
import io.micronaut.serde.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.BiFunction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PlanoServiceTest {

    private final Map<Long, PlanoPersonalizado> gravados = new LinkedHashMap<>();
    private long emUso = 0;
    private final PlanoService service = new PlanoService(new Json(ObjectMapper.getDefault()),
            falso(PlanoPersonalizadoRepository.class, (metodo, args) -> switch (metodo) {
                case "findById" -> Optional.ofNullable(gravados.get((Long) args[0]));
                case "findAllOrderByNome" -> List.copyOf(gravados.values());
                case "save", "update" -> {
                    PlanoPersonalizado p = (PlanoPersonalizado) args[0];
                    if (p.getId() == null) p.setId(gravados.size() + 1L);
                    gravados.put(p.getId(), p);
                    yield p;
                }
                case "deleteById" -> gravados.remove((Long) args[0]);
                default -> throw new UnsupportedOperationException(metodo);
            }),
            falso(EmpresaRepository.class, (metodo, args) -> emUso));

    @SuppressWarnings("unchecked")
    private static <T> T falso(Class<T> tipo, BiFunction<String, Object[], Object> resposta) {
        return (T) Proxy.newProxyInstance(tipo.getClassLoader(), new Class<?>[]{tipo}, (p, m, args) -> {
            Object r = resposta.apply(m.getName(), args);
            return m.getReturnType() == void.class ? null : r;
        });
    }

    @Test
    void empresaAcompanhaAsMudancasDoPlanoPersonalizado() {
        String id = service.criar(new PlanoRequestDTO(" Sob medida ", 7, List.of("pneus", "frota"))).id();
        Empresa e = new Empresa();
        service.aplicar(e, pedido(id, List.of("frota", "pneus")));
        assertThat(e.getPlano()).isEqualTo("custom-1");
        assertThat(e.getPlanoFuncoes()).isNull();
        assertThat(service.liberadas(e)).containsExactlyInAnyOrder("frota", "pneus");

        service.atualizar(id, new PlanoRequestDTO("Sob medida", null, List.of("frota")));
        assertThat(service.bloqueios(e)).contains("pneus").doesNotContain("frota");
    }

    @Test
    void validaPlanoPersonalizado() {
        service.criar(new PlanoRequestDTO("Sob medida", null, List.of("frota")));
        for (PlanoRequestDTO ruim : List.of(
                new PlanoRequestDTO("SOB MEDIDA", null, List.of("frota")), new PlanoRequestDTO("Básico", null, List.of("frota")),
                new PlanoRequestDTO(" ", null, List.of("frota")), new PlanoRequestDTO("x".repeat(61), null, List.of("frota")),
                new PlanoRequestDTO("A", 0, List.of("frota")), new PlanoRequestDTO("A", null, List.of()),
                new PlanoRequestDTO("A", null, List.of("ia")))) {
            assertThatThrownBy(() -> service.criar(ruim)).as(ruim.toString()).isInstanceOf(ApiException.class);
        }
    }

    @Test
    void naoExcluiPlanoEmUsoNemAlteraPlanoPadrao() {
        String id = service.criar(new PlanoRequestDTO("Sob medida", null, List.of("frota"))).id();
        emUso = 1;
        assertThatThrownBy(() -> service.excluir(id)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.excluir("basico")).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.atualizar("pro", new PlanoRequestDTO("X", null, List.of("frota")))).isInstanceOf(ApiException.class);
        emUso = 0;
        service.excluir(id);
        assertThat(gravados).isEmpty();
    }

    private static EmpresaRequestDTO pedido(String plano, List<String> funcoes) {
        return new EmpresaRequestDTO(null, null, null, null, null, null, null, null, null, null, null, null, null, null,
                null, null, null, null, null, plano, funcoes);
    }

    @Test
    void empresaSemPlanoAcessaTudoMenosAIa() {
        assertThat(service.bloqueios(new Empresa())).containsExactly("mecanico_ia");
    }

    @Test
    void planoDesconhecidoNoBancoNaoLiberaNada() {
        Empresa e = new Empresa();
        e.setPlano("extinto");
        assertThat(service.liberadas(e)).isEmpty();
    }

    @Test
    void ajusteESubstituidoAoTrocarDePlano() {
        Empresa e = new Empresa();
        List<String> comPneus = new ArrayList<>(PlanoAssinatura.BASICO.funcoes());
        comPneus.add(FuncaoPlano.PNEUS.id());
        service.aplicar(e, pedido("basico", comPneus));
        assertThat(e.getPlanoFuncoes()).isNotNull();
        assertThat(service.bloqueios(e)).doesNotContain("pneus").contains("contratos");

        service.aplicar(e, pedido(null, null)); // edição que não fala de plano
        assertThat(service.bloqueios(e)).doesNotContain("pneus");

        service.aplicar(e, pedido("essencial", null));
        assertThat(e.getPlanoFuncoes()).isNull();
        assertThat(service.bloqueios(e)).containsExactly("servicos", "mecanico_ia");
    }

    @Test
    void funcoesIguaisAoPadraoNaoViramAjuste() {
        Empresa e = new Empresa();
        service.aplicar(e, pedido("basico", PlanoAssinatura.BASICO.funcoes()));
        assertThat(e.getPlanoFuncoes()).isNull();
    }

    @Test
    void recusaPlanoOuFuncaoInexistente() {
        assertThatThrownBy(() -> service.aplicar(new Empresa(), pedido("ouro", null))).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.aplicar(new Empresa(), pedido("basico", List.of("ia")))).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> service.aplicar(new Empresa(), pedido(null, List.of("pneus")))).isInstanceOf(ApiException.class);
    }
}
