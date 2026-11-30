// Teste ponta a ponta: auditoria com filtros, contas a vencer, relatórios, Gestão à vista e ações do financeiro.
// Pré-requisitos: gateway (8080) + todos os serviços no ar, com o mesmo JWT_SECRET.
// Uso: SUPER_ADMIN_PASSWORD=... node tools/e2e-painel.mjs
const GW = process.env.GW_URL ?? "http://localhost:8080/api";
const SUPER = { login: process.env.SUPER_ADMIN_LOGIN ?? "ronaldo", senha: process.env.SUPER_ADMIN_PASSWORD };
const sufixo = Date.now().toString(36);

let ok = 0, falhas = 0;
const checa = (nome, cond, extra = "") => { if (cond) { ok++; console.log(`  ok   ${nome}`); } else { falhas++; console.log(`  FALHOU ${nome} ${extra}`); } };
const chama = async (caminho, { metodo = "GET", token, corpo } = {}) => {
  const r = await fetch(GW + caminho, {
    method: metodo,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(corpo ? { "Content-Type": "application/json" } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  let json = null; try { json = JSON.parse(texto); } catch {}
  return { status: r.status, json, texto };
};
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const ate = async (fn, tentativas = 24) => { for (let i = 0; i < tentativas; i++) { const v = await fn(); if (v) return v; await espera(500); } return null; };

// "hoje" no fuso do sistema, como o back-end
const hojeSP = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const somaDias = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const HOJE = hojeSP();

const sa = (await chama("/auth/login", { metodo: "POST", corpo: SUPER })).json.token;
const novaEmpresa = async (rotulo) => {
  const e = (await chama("/empresas", { metodo: "POST", token: sa, corpo: { nome: `Painel ${rotulo} ${sufixo}` } })).json;
  await chama(`/empresas/${e.id}/admin`, { metodo: "POST", token: sa, corpo: { nome: `Admin ${rotulo}`, login: `painel.${rotulo}.${sufixo}`, senha: "SenhaForte123" } });
  const token = (await chama("/auth/login", { metodo: "POST", corpo: { login: `painel.${rotulo}.${sufixo}`, senha: "SenhaForte123" } })).json.token;
  return { id: e.id, token, login: `painel.${rotulo}.${sufixo}` };
};
const A = await novaEmpresa("a");
const B = await novaEmpresa("b");
// usuário comum sem permissão de relatórios/seguro, só "pendencias" e "clientes"
const lim = await chama("/usuarios", { metodo: "POST", token: A.token, corpo: { nome: "Limitado", login: `lim.${sufixo}`, senha: "SenhaForte123", perfil: "OPERACIONAL", permissoes: ["pendencias", "clientes"] } });
const U = (await chama("/auth/login", { metodo: "POST", corpo: { login: `lim.${sufixo}`, senha: "SenhaForte123" } })).json.token;

console.log("Compatibilidade do financeiro com a tela");
const conta = (await chama("/contas-bancarias", { metodo: "POST", token: A.token, corpo: { nome: "Caixa", saldo: 1000 } })).json;
const lanc = await chama("/despesas/lancamento", { metodo: "POST", token: A.token, corpo: { descricao: "Aluguel", categoria: "Fixa", fornecedor: "Imobiliaria", parcelas: [{ valor: 200, data_vencimento: somaDias(HOJE, -3) }, { valor: 300, data_vencimento: somaDias(HOJE, 5) }] } });
checa("lança despesa parcelada (rota usada pela tela)", lanc.status === 201 && lanc.json.ids.length === 2, lanc.texto);
const [d1, d2] = lanc.json.ids;
const pagar = await chama(`/despesas/${d1}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "pagar", conta_banco_id: conta.id, valor_pago: 200, data_pagamento: HOJE } });
checa('ação "pagar" (nome usado pela tela) baixa a despesa', pagar.status === 200, pagar.texto);

console.log("Contas a vencer");
const cr = (await chama("/contas-receber", { metodo: "POST", token: A.token, corpo: { cliente: "Cliente Vencendo", competencia: HOJE.slice(0, 7), valor_total: 450, data_emissao: HOJE, data_vencimento: somaDias(HOJE, -2) } })).json;
const venc = await chama("/contas-vencidas", { token: A.token });
checa("devolve {pagar, receber, acesso}", venc.status === 200 && Array.isArray(venc.json?.pagar) && Array.isArray(venc.json?.receber) && venc.json.acesso?.pagar === true, venc.texto.slice(0, 200));
const parcela2 = venc.json.pagar.find((p) => p.id === d2);
checa("despesa que vence em 5 dias aparece (diasAtraso = -5)", parcela2 && parcela2.diasAtraso === -5, JSON.stringify(parcela2));
checa("despesa já paga não aparece", !venc.json.pagar.some((p) => p.id === d1));
const recv = venc.json.receber.find((c) => c.id === cr.id);
checa("conta a receber vencida aparece com 2 dias de atraso", recv && recv.diasAtraso === 2 && recv.cliente === "Cliente Vencendo", JSON.stringify(recv));
checa("outra empresa não vê estas contas", (await chama("/contas-vencidas", { token: B.token })).json.pagar.length === 0);
const vencU = await chama("/contas-vencidas", { token: U });
checa("usuário sem o módulo financeiro recebe listas vazias e acesso=false", vencU.status === 200 && vencU.json.pagar.length === 0 && vencU.json.acesso.pagar === false);

console.log("Relatórios");
const periodo = `inicio=${somaDias(HOJE, -30)}&fim=${somaDias(HOJE, 30)}`;
const rel = (servico, tipo, token = A.token) => chama(`/relatorios-${servico}?tipo=${tipo}&${periodo}`, { token });
const aPagar = await rel("financeiro", "a-pagar");
checa("a pagar: só a parcela em aberto (R$ 300)", aPagar.status === 200 && aPagar.json.linhas.length === 1 && aPagar.json.totais.valor === 300, aPagar.texto.slice(0, 250));
checa("a pagar traz colunas, linhas e totais no formato da tela", aPagar.json.colunas?.some((c) => c.chave === "valor" && c.tipo === "moeda") && Array.isArray(aPagar.json.somar));
const aReceber = await rel("financeiro", "a-receber");
checa("a receber: R$ 450 em aberto", aReceber.json?.totais?.valor === 450, aReceber.texto.slice(0, 200));
const pr = await rel("financeiro", "pagar-receber");
checa("pagar e receber juntos: saldo = 450 − 300", pr.json?.totais?.saldo === 150 && pr.json.totais.receber === 450 && pr.json.totais.pagar === 300, pr.texto.slice(0, 250));
const lucro = await rel("financeiro", "lucro-empresa");
checa("lucro: recebido 0, pago 200 (regime de caixa)", lucro.json?.totais?.pago === 200 && lucro.json.totais.recebido === 0 && lucro.json.totais.lucro === -200, lucro.texto.slice(0, 250));
checa("clientes", (await rel("financeiro", "clientes")).json?.linhas?.some((l) => l.cliente === "Cliente Vencendo" && l.aberto === 450));
checa("relatório de outra empresa não mistura dados (B vê tudo zerado)", (await rel("financeiro", "a-pagar", B.token)).json.linhas.length === 0);
checa("período ausente -> 400", (await chama("/relatorios-financeiro?tipo=a-pagar", { token: A.token })).status === 400);
checa("tipo inexistente -> 404", (await chama(`/relatorios-financeiro?tipo=xyz&${periodo}`, { token: A.token })).status === 404);
checa("sem permissão do módulo relatórios -> 403", (await rel("financeiro", "a-pagar", U)).status === 403);

// medição aprovada + parceiro para faturamento e lucro sobre parceiros
const med = (await chama("/medicoes", { metodo: "POST", token: A.token, corpo: { placas: [{ placa: "ABC1D23" }, { placa: "XYZ9K88" }], tipo_cobranca: "Valor Mensal", valor: 1000, terceiro: true, valor_terceiro: 400, corretor_valor: 50, parceiro: "Parceiro Alfa", cliente_nome: "Cliente Medição", data_medicao: HOJE, periodo: HOJE.slice(0, 7) } })).json;
await chama(`/medicoes/${med.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "aprovar" } });
const fat = await rel("operacao", "faturamento");
checa("faturamento lista a medição aprovada com as placas", fat.json?.linhas?.[0]?.numero === med.numero && fat.json.linhas[0].placas === "ABC1D23, XYZ9K88" && fat.json.totais.valor === 1000, fat.texto.slice(0, 300));
const lp = await rel("operacao", "lucro-parceiros");
checa("lucro sobre parceiros: 1000 − 400 − 50 = 550", lp.json?.linhas?.[0]?.lucro === 550, lp.texto.slice(0, 300));
const rcli = await ate(async () => { const r = await rel("financeiro", "clientes"); return r.json.linhas.find((l) => l.cliente === "Cliente Medição" && l.faturado === 1000); });
checa("clientes: medição aprovada vira faturado (via Kafka)", !!rcli);

await chama("/estoque", { metodo: "POST", token: A.token, corpo: { codigo: "F1", descricao: "Filtro de óleo", categoria: "Peças", quantidade: 10, estoque_minimo: 2, custo_unitario: 25.5 } });
const est = await rel("cadastros", "estoque");
checa("estoque: 10 × 25,50 = 255", est.json?.linhas?.[0]?.total === 255 && est.json.totais.total === 255, est.texto.slice(0, 250));
await chama("/pneus", { metodo: "POST", token: A.token, corpo: { numero: "P-1", marca: "Pirelli", condicao: "novo", data: HOJE, valor: "1.500,00" } });
const pe = await rel("cadastros", "pneus-estoque");
checa("pneus em estoque: valor texto '1.500,00' vira 1500", pe.json?.totais?.valor === 1500 && pe.json.linhas[0].situacao === "Em estoque", pe.texto.slice(0, 250));
checa("relatório de pneus (movimentações) responde", (await rel("cadastros", "pneus")).status === 200);
checa("estoque de outra empresa vazio", (await rel("cadastros", "estoque", B.token)).json.linhas.length === 0);

console.log("Gestão à vista");
const eq = (await chama("/equipamentos", { metodo: "POST", token: A.token, corpo: { placa: "ABC1D23", tipo: "Caminhão", marca: "Volvo", modelo: "FH", inmetro_venc: somaDias(HOJE, 5), outros_nome: "CRLV", outros_venc: somaDias(HOJE, 60) } })).json;
await chama("/seguros", { metodo: "POST", token: A.token, corpo: { seguradora: "Porto", numero_apolice: "AP-1", data_inicio: somaDias(HOJE, -300), data_fim: somaDias(HOJE, 6), status: "Ativo", placas: ["ABC1D23"] } });
await chama("/seguros", { metodo: "POST", token: A.token, corpo: { seguradora: "Cancelada", numero_apolice: "AP-2", data_fim: somaDias(HOJE, 3), status: "Cancelado", placas: [] } });
await chama("/contratos", { metodo: "POST", token: A.token, corpo: { numero: "CT-1", contratante: "Construtora X", obra: "Obra Y", data_fim: somaDias(HOJE, 7), status: "aprovado" } });
await chama("/contratos", { metodo: "POST", token: A.token, corpo: { numero: "CT-2", contratante: "Longe", data_fim: somaDias(HOJE, 90), status: "aprovado" } });
await chama("/revisoes", { metodo: "POST", token: A.token, corpo: { equipamento_id: eq.id, tipo: "Troca de óleo", km_proxima: 1000, observacoes: '{"kmAtual":1500}' } });
await chama("/pneu-pendencias", { metodo: "POST", token: A.token, corpo: { os_num: "OS-9", placa: "ABC1D23" } });
await chama("/romaneios", { metodo: "POST", token: A.token, corpo: { reformadora: "Reforma Pneus Ltda", status: "aberto" } });

const painel = await chama("/pendencias", { token: A.token });
const P = painel.json;
checa("painel responde com todos os blocos", painel.status === 200 && ["manuais", "contratos", "revisoes", "ajudas", "documentos", "seguros", "pneus", "romaneios", "acesso", "medicoesAGerar"].every((k) => k in P), painel.texto.slice(0, 200));
checa("documento da frota a 5 dias (Inmetro) aparece; o que vence em 60 dias não", P.documentos.some((d) => d.placa === "ABC1D23" && d.documento === "Inmetro" && d.diasParaVencer === 5) && !P.documentos.some((d) => d.documento === "CRLV"), JSON.stringify(P.documentos));
checa("seguro a vencer em 6 dias aparece; o cancelado não", P.seguros.length === 1 && P.seguros[0].numero_apolice === "AP-1" && P.seguros[0].diasParaVencer === 6 && P.seguros[0].placas[0] === "ABC1D23", JSON.stringify(P.seguros));
checa("contrato a 7 dias aparece; o de 90 dias não", P.contratos.length === 1 && P.contratos[0].numero === "CT-1" && P.contratos[0].diasParaVencer === 7, JSON.stringify(P.contratos));
checa("revisão vencida vem com placa e descrição da frota (dados de outro serviço)", P.revisoes.length === 1 && P.revisoes[0].placa === "ABC1D23" && P.revisoes[0].equipamento === "Caminhão Volvo FH" && P.revisoes[0].faltaKm === -500, JSON.stringify(P.revisoes));
checa("pneu pendente e romaneio em aberto", P.pneus.some((p) => p.os_num === "OS-9") && P.romaneios.some((r) => r.reformadora === "Reforma Pneus Ltda"));
checa("ajudas vazias; contratos sem início e ciclo não geram alerta de medição", P.ajudas.length === 0 && P.medicoesAGerar.length === 0);

const nova = await chama("/pendencias", { metodo: "POST", token: A.token, corpo: { acao: "criar_manual", titulo: "Ligar para o cliente", descricao: "Cobrar", vencimento: somaDias(HOJE, 2), responsavel: "Maria" } });
checa("cria pendência manual", nova.status === 200 && nova.json.ok === true, nova.texto);
let manual = (await chama("/pendencias", { token: A.token })).json.manuais.find((m) => m.titulo === "Ligar para o cliente");
checa("pendência manual listada com dias para vencer e permissão de excluir", manual && manual.diasParaVencer === 2 && manual.podeExcluir === true, JSON.stringify(manual));
checa("remarca", (await chama("/pendencias", { metodo: "POST", token: A.token, corpo: { acao: "remarcar_manual", id: manual.id, vencimento: somaDias(HOJE, 9) } })).status === 200);
manual = (await chama("/pendencias", { token: A.token })).json.manuais.find((m) => m.id === manual.id);
checa("remarcação contada", manual.remarcacoes === 1 && manual.diasParaVencer === 9, JSON.stringify(manual));
checa("outra empresa não enxerga nem altera a pendência -> 404", (await chama("/pendencias", { metodo: "POST", token: B.token, corpo: { acao: "concluir_manual", id: manual.id } })).status === 404);
checa("painel de B não mostra nada de A", (await chama("/pendencias", { token: B.token })).json.manuais.length === 0);
checa("conclui", (await chama("/pendencias", { metodo: "POST", token: A.token, corpo: { acao: "concluir_manual", id: manual.id } })).status === 200);
checa("concluída sai do painel", !(await chama("/pendencias", { token: A.token })).json.manuais.some((m) => m.id === manual.id));
checa("ação inválida -> 400", (await chama("/pendencias", { metodo: "POST", token: A.token, corpo: { acao: "x" } })).status === 400);
checa("ajuda recorrente ainda indisponível -> 400 com mensagem", (await chama("/pendencias", { metodo: "POST", token: A.token, corpo: { acao: "confirmar_ajuda", ajudaId: "1", mes: "2030-01" } })).status === 400);
const PU = (await chama("/pendencias", { token: U })).json;
checa("usuário sem os módulos vê o painel, mas sem os blocos deles", PU.contratos.length === 0 && PU.seguros.length === 0 && PU.documentos.length === 0 && PU.revisoes.length === 0 && PU.acesso.contratos === false);
checa("usuário sem permissão de editar não cria pendência -> 403", (await chama("/pendencias", { metodo: "POST", token: U, corpo: { acao: "criar_manual", titulo: "x" } })).status === 403);

console.log("Retornar medição pela conta a receber");
const med2 = (await chama("/medicoes", { metodo: "POST", token: A.token, corpo: { placas: [], tipo_cobranca: "Valor Mensal", valor: 700, terceiro: false, cliente_nome: "Cliente Retorno", data_medicao: HOJE, periodo: HOJE.slice(0, 7) } })).json;
await chama(`/medicoes/${med2.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "aprovar" } });
const conta2 = await ate(async () => (await chama("/contas-receber", { token: A.token })).json.data.find((c) => String(c.medicao_id) === String(med2.id)));
checa("conta a receber gerada pela medição", !!conta2);
const ret = await chama(`/contas-receber/${conta2.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "retornar_medicao", motivo: "erro de digitação no valor" } });
checa("retornar_medicao pela conta a receber (financeiro → operação)", ret.status === 200, ret.texto);
checa("medição voltou para aguardando", (await chama(`/medicoes/${med2.id}`, { token: A.token })).json.status === "aguardando");
checa("conta a receber foi removida (evento Kafka)", !!(await ate(async () => !(await chama("/contas-receber", { token: A.token })).json.data.some((c) => c.id === conta2.id))));
checa("retornar_medicao sem motivo -> 400", (await chama(`/contas-receber/${cr.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "retornar_medicao" } })).status === 400);
checa("retornar_medicao de conta sem medição -> 400", (await chama(`/contas-receber/${cr.id}/acao`, { metodo: "POST", token: A.token, corpo: { acao: "retornar_medicao", motivo: "tentativa sem medição" } })).status === 400);

console.log("Auditoria (contrato da tela)");
await chama("/clientes", { metodo: "POST", token: A.token, corpo: { nome: `Cliente Auditado ${sufixo}` } });
await chama("/clientes", { metodo: "POST", token: B.token, corpo: { nome: `Cliente de B ${sufixo}` } });
await espera(3500);
const aud = await chama("/auditoria?limite=5&pagina=1", { token: A.token });
checa("devolve {data, total, pagina, limite, filtros}", aud.status === 200 && Array.isArray(aud.json?.data) && typeof aud.json.total === "number" && aud.json.pagina === 1 && aud.json.limite === 5 && Array.isArray(aud.json.filtros?.modulos), aud.texto.slice(0, 200));
checa("paginação respeita o limite", aud.json.data.length <= 5 && aud.json.total > 5);
const pg2 = await chama("/auditoria?limite=5&pagina=2", { token: A.token });
checa("página 2 traz outros registros", pg2.json.data.length > 0 && pg2.json.data[0].id !== aud.json.data[0].id && pg2.json.pagina === 2);
checa("filtros da tela: módulos e ações disponíveis", aud.json.filtros.modulos.includes("clientes") && aud.json.filtros.acoes.includes("CRIAR") && aud.json.filtros.usuarios.length > 0);
const porModulo = await chama("/auditoria?modulo=clientes&limite=50", { token: A.token });
checa("filtro por módulo", porModulo.json.data.length > 0 && porModulo.json.data.every((r) => r.modulo === "clientes"));
checa("filtro por ação", (await chama("/auditoria?acao=APROVAR&limite=50", { token: A.token })).json.data.every((r) => r.acao === "APROVAR"));
const busca = await chama(`/auditoria?busca=${encodeURIComponent("Auditado " + sufixo)}`, { token: A.token });
checa("busca por texto livre", busca.json.total >= 1 && busca.json.data[0].descricao.includes(sufixo), busca.texto.slice(0, 200));
checa("busca com curingas (%, _) é tratada como texto", (await chama(`/auditoria?busca=${encodeURIComponent("%")}`, { token: A.token })).json.total === 0);
checa("período: hoje inclui os registros", (await chama(`/auditoria?inicio=${HOJE}&fim=${somaDias(HOJE, 1)}&limite=1`, { token: A.token })).json.total > 0);
checa("período no passado não traz nada", (await chama(`/auditoria?inicio=2000-01-01&fim=2000-01-02`, { token: A.token })).json.total === 0);
checa("data inválida -> 400", (await chama("/auditoria?inicio=ontem", { token: A.token })).status === 400);
checa("trilha de A só tem eventos de A", aud.json.data.every((r) => r.empresa_id === A.id));
const audB = await chama(`/auditoria?busca=${encodeURIComponent("de B " + sufixo)}`, { token: A.token });
checa("A não enxerga o cliente criado por B", audB.json.total === 0);
checa("usuário comum não acessa a auditoria -> 403", (await chama("/auditoria", { token: U })).status === 403);

console.log(`\n${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
