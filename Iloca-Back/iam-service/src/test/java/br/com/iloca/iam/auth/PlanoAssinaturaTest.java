package br.com.iloca.iam.auth;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.shared.security.PlanoAssinatura;
import br.com.iloca.shared.security.Sessao;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Matriz do documento "iLoca – Planos e regras de programação" V01 e o efeito dela na sessão. */
class PlanoAssinaturaTest {

    private static Sessao sessao(PlanoAssinatura plano, String perfil, String... permissoes) {
        Set<String> bloqueios = new HashSet<>(FuncaoPlano.ids());
        bloqueios.removeAll(plano.funcoes());
        return new Sessao(1L, 1L, perfil, "Teste", Set.of(permissoes), bloqueios);
    }

    @Test
    void individualEBasicoTemAsMesmasFuncoes() {
        assertThat(PlanoAssinatura.BASICO_INDIVIDUAL.funcoes()).isEqualTo(PlanoAssinatura.BASICO.funcoes());
    }

    @Test
    void basicoNaoIncluiOsItensMarcadosNaoNaMatriz() {
        List<String> fora = FuncaoPlano.ids().stream().filter(f -> !PlanoAssinatura.BASICO.funcoes().contains(f)).toList();
        assertThat(fora).containsExactlyInAnyOrder("contas_vencer", "corretores", "seguros", "parceiros", "contratos",
                "medicoes_parceiros", "nfe", "implementos", "os_pneus", "revisao_frota", "vendas_avarias", "venda_ativo",
                "pneus", "romaneios", "carcacas", "historico_veiculo", "consultas", "checklists", "auditoria", "servicos", "robo_zap", "mecanico_ia");
    }

    @Test
    void essencialSoNaoIncluiServicosEProETesteIncluemTudo() {
        assertThat(FuncaoPlano.ids()).filteredOn(f -> !PlanoAssinatura.ESSENCIAL.funcoes().contains(f)).containsExactly("servicos", "mecanico_ia");
        assertThat(FuncaoPlano.ids()).filteredOn(f -> !PlanoAssinatura.PRO.funcoes().contains(f)).containsExactly("mecanico_ia");
        assertThat(PlanoAssinatura.TESTE_GRATIS.funcoes()).isEqualTo(PlanoAssinatura.PRO.funcoes());
    }

    @Test
    void planoValeAteParaOAdmin() {
        Sessao admin = sessao(PlanoAssinatura.BASICO, "ADMIN");
        for (String modulo : List.of("pneus", "contratos", "corretores", "seguro", "nf_e", "venda_avaria", "contas_vencidas")) {
            for (Acao acao : Acao.values()) assertThat(admin.pode(modulo, acao)).as(modulo + acao).isFalse();
        }
        for (String acao : List.of("pneus:romaneio", "manutencao:os_pneus", "rel:pneus", "rel:historico-manutencao", "rel:parceiros")) {
            assertThat(admin.podeAcao(acao)).as(acao).isFalse();
        }
        for (String modulo : List.of("clientes", "frota", "manutencao", "medicoes", "parceiros", "acomp_revisao", "estoque", "relatorios", "configuracoes")) {
            assertThat(admin.pode(modulo, Acao.EDITAR)).as(modulo).isTrue();
        }
        assertThat(admin.podeAcao("manutencao:os_corretiva")).isTrue();
        assertThatThrownBy(() -> admin.exigir("pneus", Acao.VER)).isInstanceOf(ApiException.class);
        assertThatThrownBy(() -> admin.exigirFuncao(FuncaoPlano.AUDITORIA)).isInstanceOf(ApiException.class);
    }

    @Test
    void checklistDoBasicoSoLe() {
        Sessao admin = sessao(PlanoAssinatura.BASICO, "ADMIN");
        assertThat(admin.pode("checklist", Acao.VER)).isTrue();
        assertThat(admin.pode("checklist", Acao.CRIAR)).isFalse();
    }

    @Test
    void permissaoDoUsuarioNaoAmpliaOPlanoNemOPlanoAmpliaAPermissao() {
        assertThat(sessao(PlanoAssinatura.BASICO, "OPERACIONAL", "pneus", "pneus:editar").pode("pneus", Acao.VER)).isFalse();
        assertThat(sessao(PlanoAssinatura.PRO, "OPERACIONAL", "clientes").pode("pneus", Acao.VER)).isFalse();
        assertThat(sessao(PlanoAssinatura.PRO, "OPERACIONAL", "pneus").pode("pneus", Acao.VER)).isTrue();
    }

    @Test
    void moduloCompartilhadoSoFechaQuandoTodasAsFuncoesDeleEstaoFora() {
        assertThat(FuncaoPlano.permite(Set.of("parceiros"), "parceiros")).isTrue();
        assertThat(FuncaoPlano.permite(Set.of("parceiros", "fornecedores"), "parceiros:editar")).isFalse();
    }

    @Test
    void tokenSemAClaimNaoBloqueia() {
        assertThat(new Sessao(1L, 1L, "ADMIN", "x", Set.of()).pode("pneus", Acao.VER)).isTrue();
    }
}
