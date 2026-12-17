package br.com.iloca.iam.auth;

import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.AcoesPermissao;
import br.com.iloca.shared.security.BlocosPendencias;
import br.com.iloca.shared.security.Sessao;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/**
 * Catálogo dos módulos que o ADMIN pode liberar. Cada módulo tem quatro chaves:
 * "modulo" (acessar), "modulo:criar", "modulo:editar" (alterar) e "modulo:excluir" (só quem for autorizado).
 * Alguns módulos têm ainda ações específicas (AcoesPermissao), ex.: "pneus:romaneio", "corretores:valores".
 * Não existe chave de administração aqui: ninguém ganha poder de ADMIN por permissão.
 */
public final class PermissoesCatalogo {

    public static final List<String> MODULOS = List.of(
            "acomp_revisao", "ajuda", "ajudas_motoristas", "checklist", "clientes", "configuracoes",
            "contas_pagar", "contas_receber", "contas_vencidas", "contratos", "corretores", "dashboard", "empresas", "estoque",
            "fluxo", "frota", "funcionarios", "lista_compras", "manutencao", "medicoes", "mobilizacao", "nf_e", "parceiros",
            "pendencias", "pneus", "prejuizos", "propostas", "relatorios", "seguro", "tratativas", "venda_avaria");

    private PermissoesCatalogo() {}

    public static List<String> todas() {
        List<String> todas = new ArrayList<>();
        for (String m : MODULOS) {
            todas.add(Sessao.chave(m, Acao.VER));
            todas.add(Sessao.chave(m, Acao.CRIAR));
            todas.add(Sessao.chave(m, Acao.EDITAR));
            todas.add(Sessao.chave(m, Acao.EXCLUIR));
            todas.addAll(AcoesPermissao.porModulo().getOrDefault(m, List.of()));
        }
        return todas;
    }

    /** Padrão de um usuário novo sem permissões explícitas: só visualizar os módulos (menos o cadastro de empresas). */
    public static List<String> padrao() {
        List<String> padrao = new ArrayList<>(MODULOS);
        padrao.remove("empresas");
        // relatórios continuam liberados para quem usa o padrão (antes não havia interruptor por relatório)
        AcoesPermissao.RELATORIOS.forEach(r -> padrao.add(AcoesPermissao.relatorio(r)));
        return padrao;
    }

    /** Rejeita chaves fora do catálogo (impede inventar permissões) e remove duplicadas. */
    public static List<String> validar(List<String> pedidas) {
        Set<String> validas = new LinkedHashSet<>();
        Set<String> catalogo = new LinkedHashSet<>(todas());
        // aceitos, mas fora do catálogo: "Marcar tudo" não pode ligar bloqueios
        BlocosPendencias.BLOCOS.forEach(b -> catalogo.add(BlocosPendencias.bloqueio(b)));
        for (String p : pedidas) {
            if (!catalogo.contains(p)) throw ApiException.invalido("Permissão desconhecida: " + p);
            validas.add(p);
        }
        return new ArrayList<>(validas);
    }
}
