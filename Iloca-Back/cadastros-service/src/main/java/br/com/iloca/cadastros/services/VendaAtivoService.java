package br.com.iloca.cadastros.services;

import br.com.iloca.shared.security.FuncaoPlano;
import br.com.iloca.cadastros.common.equipamento.Equipamento;
import br.com.iloca.cadastros.common.equipamento.VendaAtivoRequestDTO;
import br.com.iloca.cadastros.common.implemento.Implemento;
import br.com.iloca.cadastros.kafka.AtivoProducer;
import br.com.iloca.cadastros.kafka.AtivoVendidoEventDTO;
import br.com.iloca.cadastros.kafka.FinanciamentoGeradoEventDTO.Parcela;
import br.com.iloca.cadastros.repositories.EquipamentoRepository;
import br.com.iloca.cadastros.repositories.ImplementoRepository;
import br.com.iloca.shared.error.ApiException;
import br.com.iloca.shared.kafka.Auditor;
import br.com.iloca.shared.security.Acao;
import br.com.iloca.shared.security.Sessao;
import br.com.iloca.shared.util.Conv;
import io.micronaut.transaction.annotation.Transactional;
import jakarta.inject.Singleton;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/** Venda de ativo da frota: marca o veículo como vendido e manda as parcelas para o Contas a Receber. */
@Singleton
public class VendaAtivoService {

    private static final int MAX_PARCELAS = 121; // entrada + 120

    private final EquipamentoRepository equipamentos;
    private final ImplementoRepository implementos;
    private final AtivoProducer producer;
    private final Auditor auditor;

    public VendaAtivoService(EquipamentoRepository equipamentos, ImplementoRepository implementos, AtivoProducer producer, Auditor auditor) {
        this.equipamentos = equipamentos;
        this.implementos = implementos;
        this.producer = producer;
        this.auditor = auditor;
    }

    @Transactional
    public void vender(Sessao s, Long id, VendaAtivoRequestDTO r) {
        Long tenant = s.exigir("frota", Acao.EDITAR);
        s.exigir("contas_receber", Acao.CRIAR);
        s.exigirFuncao(FuncaoPlano.VENDA_ATIVO);
        Equipamento e = equipamentos.findByIdAndEmpresaId(id, tenant).orElseThrow(() -> ApiException.naoEncontrado("Veículo não encontrado."));
        if ("vendido".equalsIgnoreCase(e.getStatus())) throw ApiException.conflito("Este veículo já foi vendido.");

        String cliente = r.cliente() == null ? "" : r.cliente().trim();
        if (cliente.isEmpty()) throw ApiException.invalido("Informe o cliente.");
        if (cliente.length() > 255) throw ApiException.invalido("O nome do cliente aceita no máximo 255 caracteres.");
        LocalDate data = Conv.data(r.dataVenda(), "data_venda");
        if (data == null) throw ApiException.invalido("Informe a data da venda.");
        BigDecimal valor = Conv.decimal(r.valor(), "valor");
        List<Parcela> parcelas = parcelas(valor, r.parcelas());

        List<Implemento> doVeiculo = implementos.findByEmpresaIdOrderByIdDesc(tenant).stream()
                .filter(i -> id.equals(i.getEquipamentoId())).toList();
        List<Long> escolhidos = r.implementos() == null ? List.of() : r.implementos();
        if (!doVeiculo.stream().map(Implemento::getId).toList().containsAll(escolhidos)) {
            throw ApiException.invalido("Implemento não pertence a este veículo.");
        }
        List<String> vendidos = new ArrayList<>();
        for (Implemento i : doVeiculo) {
            if (escolhidos.contains(i.getId())) {
                vendidos.add(i.getNumero());
            } else {
                i.setEquipamentoId(null); // não foi na venda: fica disponível na frota
                implementos.update(i);
            }
        }
        if (Boolean.TRUE.equals(r.implementoDoCadastro()) && Integer.valueOf(1).equals(e.getPossuiImplemento())) {
            vendidos.add(String.join(" ", java.util.stream.Stream.of(e.getTipoImplemento(), e.getMarcaImplemento(), e.getModeloImplemento())
                    .filter(v -> v != null && !v.isBlank()).toList()));
        }

        String veiculo = e.getPlaca() == null || e.getPlaca().isBlank() ? "veículo " + e.getId() : e.getPlaca();
        String descricao = "Venda de ativo " + veiculo
                + (vendidos.isEmpty() ? " sem implemento" : " com implemento " + String.join(", ", vendidos));
        if (r.observacoes() != null && !r.observacoes().isBlank()) descricao += " - " + r.observacoes().trim();

        String registro = "%s: vendido em %s para %s por %s.".formatted(descricao, data.format(DateTimeFormatter.ofPattern("dd/MM/yyyy")),
                cliente, NumberFormat.getCurrencyInstance(Locale.of("pt", "BR")).format(valor));
        e.setStatus("Vendido");
        e.setObservacoes(e.getObservacoes() == null || e.getObservacoes().isBlank() ? registro : e.getObservacoes() + "\n" + registro);
        equipamentos.update(e);

        // o financeiro usa este código para não lançar duas vezes a mesma mensagem (cabe nos 20 de venda_id)
        String vendaId = "AT-" + id + "-" + Long.toString(System.currentTimeMillis() / 1000, 36);
        producer.vendido(String.valueOf(tenant), new AtivoVendidoEventDTO(tenant, vendaId, cliente, data, descricao, parcelas));
        auditor.registrar(s, "VENDER", "frota", id, registro);
    }

    static List<Parcela> parcelas(BigDecimal valor, Object bruto) {
        if (valor == null || valor.signum() <= 0) throw ApiException.invalido("Informe o valor da venda.");
        if (!(bruto instanceof List<?> lista) || lista.isEmpty()) throw ApiException.invalido("Informe as parcelas da venda.");
        if (lista.size() > MAX_PARCELAS) throw ApiException.invalido("A venda aceita no máximo 120 parcelas mais a entrada.");
        List<Parcela> saida = new ArrayList<>();
        BigDecimal soma = BigDecimal.ZERO;
        for (Object item : lista) {
            int numero = saida.size() + 1;
            if (!(item instanceof Map<?, ?> m)) throw ApiException.invalido("Parcela " + numero + " inválida.");
            BigDecimal v = Conv.decimal(m.get("valor"), "valor da parcela " + numero);
            LocalDate vencimento = Conv.data(m.get("data_vencimento"), "vencimento da parcela " + numero);
            if (v == null || v.signum() <= 0) throw ApiException.invalido("Informe o valor da parcela " + numero + ".");
            if (vencimento == null) throw ApiException.invalido("Informe o vencimento da parcela " + numero + ".");
            soma = soma.add(v);
            saida.add(new Parcela(v, vencimento));
        }
        if (soma.compareTo(valor) != 0) throw ApiException.invalido("A soma das parcelas precisa ser igual ao valor da venda.");
        return saida;
    }
}
