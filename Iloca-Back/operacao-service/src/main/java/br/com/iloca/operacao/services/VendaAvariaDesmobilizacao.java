package br.com.iloca.operacao.services;

import br.com.iloca.operacao.common.venda.VendaRequestDTO;
import br.com.iloca.operacao.common.venda.VendaResponseDTO;
import br.com.iloca.operacao.common.vendaitem.VendaItem;
import br.com.iloca.operacao.repositories.VendaItemRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import br.com.iloca.shared.util.Ids;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Atalho da desmobilização: grava a venda/avaria com os itens (mesma regra do sistema anterior). */
@Singleton
class VendaAvariaDesmobilizacao {

    private final VendaService vendas;
    private final VendaItemRepository itens;

    VendaAvariaDesmobilizacao(VendaService vendas, VendaItemRepository itens) {
        this.vendas = vendas;
        this.itens = itens;
    }

    /** Chamado dentro da transação da mobilização. */
    void criar(Sessao sessao, String tipoMobilizacao, Object bruto) {
        if (tipoMobilizacao == null || !tipoMobilizacao.toUpperCase().startsWith("DESMOBILIZ")) {
            throw ApiException.invalido("A venda/avaria só pode ser gerada junto com uma desmobilização.");
        }
        if (!(bruto instanceof Map<?, ?> venda) || !(venda.get("items") instanceof List<?> entrada) || entrada.isEmpty()) {
            throw ApiException.invalido("Adicione ao menos um item à venda/avaria.");
        }
        String placa = texto(venda.get("placa_medicao")).toUpperCase();
        if (placa.isEmpty()) throw ApiException.invalido("Informe a placa da medição.");

        List<VendaItem> lista = new ArrayList<>();
        BigDecimal total = BigDecimal.ZERO;
        for (Object o : entrada) {
            int numero = lista.size() + 1;
            if (!(o instanceof Map<?, ?> m)) throw ApiException.invalido("Item " + numero + " da venda inválido.");
            String descricao = texto(m.get("desc"));
            BigDecimal quantidade = Conv.decimal(m.get("qtd"), "quantidade do item " + numero);
            BigDecimal valor = Conv.decimal(m.get("val"), "valor do item " + numero);
            if (descricao.isEmpty()) throw ApiException.invalido("Informe a descrição do item " + numero + ".");
            if (quantidade == null || quantidade.signum() <= 0) throw ApiException.invalido("A quantidade do item " + numero + " deve ser maior que zero.");
            if (valor == null || valor.signum() < 0) throw ApiException.invalido("Informe o valor do item " + numero + ".");
            VendaItem item = new VendaItem();
            item.setId(Ids.novo());
            item.setDescricao(descricao.substring(0, Math.min(255, descricao.length())));
            item.setQuantidade(quantidade);
            item.setValor(valor.setScale(2, RoundingMode.HALF_UP));
            item.setTipo("Serviço");
            item.setFonte("manual");
            lista.add(item);
            total = total.add(quantidade.multiply(item.getValor()));
        }
        total = total.setScale(2, RoundingMode.HALF_UP);

        VendaResponseDTO salva = vendas.criar(sessao, new VendaRequestDTO(null, texto(venda.get("cliente")), venda.get("data"), null, null, null, null,
                texto(venda.get("observacoes")), total, BigDecimal.ZERO, total, "pendente", false, null, true, true,
                "-".equals(venda.get("sinal_medicao")) ? "-" : "+", placa, null, null, null));
        Long tenant = sessao.exigir("venda_avaria", Acao.EDITAR);
        for (VendaItem item : lista) {
            item.setEmpresaId(tenant);
            item.setVendaId(salva.id());
            itens.save(item);
        }
    }

    private static String texto(Object v) {
        return v == null ? "" : String.valueOf(v).trim();
    }
}
