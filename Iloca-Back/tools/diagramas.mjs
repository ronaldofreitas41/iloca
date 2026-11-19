// Gera os diagramas do README em docs/diagramas/*.svg (e o render em PNG é feito por tools/diagramas-png.mjs).
// Uso: node tools/diagramas.mjs
import fs from "node:fs";
import path from "node:path";

const saida = path.resolve(import.meta.dirname, "../docs/diagramas");
fs.mkdirSync(saida, { recursive: true });

const C = {
  azul: ["#dbeafe", "#2563eb", "#1e3a8a"],
  verde: ["#dcfce7", "#16a34a", "#14532d"],
  laranja: ["#ffedd5", "#ea580c", "#7c2d12"],
  roxo: ["#ede9fe", "#7c3aed", "#4c1d95"],
  cinza: ["#f1f5f9", "#64748b", "#1e293b"],
  vermelho: ["#fee2e2", "#dc2626", "#7f1d1d"],
  amarelo: ["#fef9c3", "#ca8a04", "#713f12"],
  branco: ["#ffffff", "#94a3b8", "#1e293b"],
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const FONTE = "font-family=\"Segoe UI, Roboto, Helvetica, Arial, sans-serif\"";

class Svg {
  constructor(w, h, titulo, subtitulo) {
    this.w = w; this.h = h; this.p = [];
    this.texto(w / 2, 32, titulo, { size: 22, weight: 700, anchor: "middle", fill: "#0f172a" });
    if (subtitulo) this.texto(w / 2, 54, subtitulo, { size: 12.5, anchor: "middle", fill: "#475569" });
  }
  add(s) { this.p.push(s); return this; }
  texto(x, y, s, { size = 12, weight = 400, anchor = "start", fill = "#1e293b", italic = false } = {}) {
    return this.add(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${fill}"${italic ? ' font-style="italic"' : ""}>${esc(s)}</text>`);
  }
  // caixa com título e linhas
  caixa(x, y, w, h, titulo, linhas = [], { cor = C.azul, tracejado = false, tsize = 13.5, lsize = 11, centro = true, raio = 10 } = {}) {
    const [fill, stroke, tc] = cor;
    this.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${raio}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"${tracejado ? ' stroke-dasharray="6 4"' : ""}/>`);
    const ax = centro ? x + w / 2 : x + 12;
    const an = centro ? "middle" : "start";
    let ty = y + 22;
    if (titulo) { this.texto(ax, ty, titulo, { size: tsize, weight: 700, anchor: an, fill: tc }); ty += 4; }
    for (const l of linhas) { ty += lsize + 5; this.texto(ax, ty, l, { size: lsize, anchor: an, fill: "#334155" }); }
    return this;
  }
  grupo(x, y, w, h, rotulo, { cor = C.cinza } = {}) {
    this.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${cor[0]}" fill-opacity="0.35" stroke="${cor[1]}" stroke-width="1.4" stroke-dasharray="8 5"/>`);
    this.texto(x + 14, y + 20, rotulo, { size: 12.5, weight: 700, fill: cor[2] });
    return this;
  }
  // seta por pontos [[x,y],...]
  seta(pts, { cor = "#475569", tracejado = false, dupla = false, largura = 1.8 } = {}) {
    const id = cor.replace("#", "");
    const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
    this.add(`<path d="${d}" fill="none" stroke="${cor}" stroke-width="${largura}"${tracejado ? ' stroke-dasharray="7 5"' : ""} marker-end="url(#a${id})"${dupla ? ` marker-start="url(#s${id})"` : ""}/>`);
    this.cores = this.cores ?? new Set(); this.cores.add(cor);
    return this;
  }
  rotulo(x, y, s, { cor = "#0f172a", anchor = "middle", size = 11 } = {}) {
    const w = s.length * size * 0.56 + 10;
    const rx = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    this.add(`<rect x="${rx}" y="${y - size - 1}" width="${w}" height="${size + 7}" rx="4" fill="#ffffff" fill-opacity="0.92"/>`);
    return this.texto(anchor === "middle" ? x : anchor === "end" ? x - 5 : x + 5, y + 1, s, { size, anchor, fill: cor, weight: 600 });
  }
  salvar(nome) {
    const defs = [...(this.cores ?? [])].map((c) => {
      const id = c.replace("#", "");
      return `<marker id="a${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c}"/></marker>` +
        `<marker id="s${id}" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M10 0 L0 5 L10 10 z" fill="${c}"/></marker>`;
    }).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" ${FONTE}>` +
      `<defs>${defs}</defs><rect width="100%" height="100%" fill="#ffffff"/>${this.p.join("\n")}</svg>`;
    fs.writeFileSync(path.join(saida, nome), svg);
  }
}

// ═════════ 1. Arquitetura geral ═════════
{
  const s = new Svg(1240, 830, "Arquitetura geral", "Front-end → gateway → microsserviços → PostgreSQL, com Kafka para eventos assíncronos");
  s.caixa(520, 72, 200, 56, "Front-end", ["Next.js (navegador)"], { cor: C.cinza });
  s.caixa(420, 168, 400, 70, "API Gateway  :8080", ["valida JWT · CORS · roteia /api/{recurso}/** e /api/{serviço}/**"], { cor: C.roxo });
  s.seta([[620, 128], [620, 168]], { cor: "#7c3aed" });
  s.rotulo(745, 152, "HTTPS + Authorization: Bearer <JWT>");

  s.grupo(30, 280, 1180, 238, "");
  const sv = [
    ["iam-service", ":8081", C.roxo, ["Login · JWT", "Empresas (tenants)", "Usuários", "Perfis / permissões", "", "BD iloca_iam"]],
    ["cadastros", ":8082", C.azul, ["Clientes · Parceiros", "Funcionários", "Frota · Implementos", "Estoque · Pneus", "Checklists", "BD iloca_cadastros"]],
    ["comercial", ":8083", C.azul, ["Propostas", "Contratos", "Tabelas de preços", "Prazos", "", "BD iloca_comercial"]],
    ["operacao", ":8084", C.azul, ["Medições", "Mobilizações", "Manutenção / OS", "Vendas · NFs", "Seguros · Revisões", "BD iloca_operacao"]],
    ["financeiro", ":8085", C.verde, ["Contas a pagar", "Contas a receber", "Contas bancárias", "Prejuízos", "Investimentos", "BD iloca_financeiro"]],
    ["alertas", ":8086", C.azul, ["Pendências", "", "", "", "", "BD iloca_alertas"]],
    ["documentos", ":8087", C.cinza, ["Metadados", "S3 / MinIO", "(esqueleto)", "", "", "BD iloca_documentos"]],
    ["auditoria", ":8088", C.amarelo, ["Consome auditoria", "Trilha por empresa", "Somente ADMIN", "", "", "BD iloca_auditoria"]],
  ];
  const cx = [];
  sv.forEach(([nome, porta, cor, linhas], i) => {
    const x = 44 + i * 146;
    cx.push(x + 68);
    s.caixa(x, 322, 136, 172, `${nome} ${porta}`, linhas, { cor, tsize: 12, lsize: 10.5, tracejado: nome === "documentos" });
  });
  // barramento gateway -> serviços
  s.add(`<line x1="620" y1="238" x2="620" y2="262" stroke="#7c3aed" stroke-width="1.8"/>`);
  s.add(`<line x1="${cx[0]}" y1="262" x2="${cx[7]}" y2="262" stroke="#7c3aed" stroke-width="1.8"/>`);
  cx.forEach((x) => s.seta([[x, 262], [x, 322]], { cor: "#7c3aed" }));

  // Kafka
  s.add(`<rect x="30" y="590" width="1180" height="64" rx="12" fill="#ffedd5" stroke="#ea580c" stroke-width="1.8"/>`);
  s.texto(620, 616, "Apache Kafka", { size: 15, weight: 700, anchor: "middle", fill: "#7c2d12" });
  s.texto(620, 638, "iloca.auditoria  ·  iloca.medicao.aprovada  ·  iloca.medicao.retornada  ·  iloca.empresas        (↓ serviços publicam   ↑ consomem)", { size: 12, anchor: "middle", fill: "#7c2d12" });
  cx.forEach((x, i) => {
    if (i === 6) return;
    if (i === 7) s.seta([[x, 590], [x, 494]], { cor: "#ea580c" });
    else if (i === 4) s.seta([[x, 500], [x, 590]], { cor: "#ea580c", dupla: true });
    else s.seta([[x, 494], [x, 590]], { cor: "#ea580c" });
  });
  // rótulo do grupo por último, com fundo branco, para as setas não cortarem o texto
  s.rotulo(44, 299, "Microsserviços — Micronaut 5 · Java 25 · cada serviço revalida o JWT e tem seu próprio banco", { anchor: "start", size: 12.5, cor: "#1e293b" });

  s.caixa(30, 690, 1180, 50, "PostgreSQL 16", ["um banco por serviço (database-per-service) · migrations Flyway · empresa_id NOT NULL em toda tabela de negócio"], { cor: C.azul, lsize: 11.5 });
  s.caixa(30, 758, 1180, 50, "shared (biblioteca comum)", ["TenantEntity/TenantRepository · Sessao (JWT + permissões) · CrudService · erros · auditoria Kafka · numeração por empresa"], { cor: C.cinza, lsize: 11.5 });
  s.salvar("01-arquitetura.svg");
}

// ═════════ 2. Ciclo de uma requisição ═════════
{
  const s = new Svg(1280, 800, "Ciclo de uma requisição e isolamento por empresa", "Exemplo: POST /api/clientes — a empresa é sempre a do JWT, nunca a do corpo da requisição");
  const parts = [["Front-end", 80, C.cinza], ["Gateway", 262, C.roxo], ["Controller", 452, C.azul], ["Service", 650, C.azul], ["Repository", 850, C.azul], ["PostgreSQL", 1030, C.verde], ["Kafka", 1190, C.laranja]];
  const X = Object.fromEntries(parts.map(([n, x]) => [n, x]));
  parts.forEach(([n, x, cor]) => {
    s.caixa(x - 60, 74, 120, 40, n, [], { cor, tsize: 13 });
    s.add(`<line x1="${x}" y1="114" x2="${x}" y2="720" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="5 5"/>`);
  });
  let y = 160;
  const msg = (de, para, txt, { ret = false, cor = "#334155" } = {}) => {
    s.seta([[X[de], y], [X[para], y]], { cor, tracejado: ret });
    const mx = (X[de] + X[para]) / 2;
    s.rotulo(mx, y - 7, txt, { cor: "#0f172a", size: 11 });
    y += 54;
  };
  const nota = (quem, txt, cor = C.amarelo) => {
    const w = Math.max(190, txt.length * 6.1 + 24);
    s.caixa(X[quem] - w / 2, y - 22, w, 34, "", [], { cor, raio: 8 });
    s.texto(X[quem], y, txt, { size: 11, anchor: "middle", fill: "#1e293b", weight: 600 });
    y += 54;
  };
  msg("Front-end", "Gateway", "POST /api/clientes · Authorization: Bearer JWT");
  nota("Gateway", "valida assinatura e expiração do JWT · escolhe o serviço pelo recurso");
  msg("Gateway", "Controller", "POST /clientes (repassa o mesmo token)");
  nota("Controller", "revalida o JWT · Sessao.de(auth) → empresaId, perfil, permissões");
  msg("Controller", "Service", "criar(sessao, dto)");
  nota("Service", "exigir('clientes', EDITAR) → 403 sem permissão · tenant = empresaId do JWT", C.vermelho);
  msg("Service", "Repository", "save(entidade) com empresa_id do JWT");
  msg("Repository", "PostgreSQL", "INSERT ... empresa_id = ?");
  msg("PostgreSQL", "Service", "registro gravado", { ret: true });
  msg("Service", "Kafka", "iloca.auditoria  (CRIAR · clientes · id)", { cor: "#ea580c" });
  msg("Controller", "Front-end", "201 Created + ResponseDTO", { ret: true });
  s.caixa(40, 728, 1200, 52, "Leitura, edição e exclusão", ["findByIdAndEmpresaId(id, empresaId) — um ID de outra empresa não existe para quem pergunta: a resposta é 404, nunca o dado."], { cor: C.verde, lsize: 11.5 });
  s.salvar("02-requisicao-multiempresa.svg");
}

// ═════════ 3. Hierarquia ═════════
{
  const s = new Svg(1200, 720, "Hierarquia de usuários e isolamento entre empresas", "SUPER_ADMIN cria empresas; cada ADMIN gerencia somente a própria empresa");
  s.caixa(450, 76, 300, 84, "SUPER_ADMIN", ["Cadastra e gerencia empresas", "Cria o 1º ADMIN de cada empresa"], { cor: C.roxo, tsize: 16 });
  s.add(`<line x1="750" y1="118" x2="800" y2="118" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4 4"/>`);
  s.rotulo(802, 122, "Não acessa dados de negócio (403)", { cor: "#7f1d1d", anchor: "start", size: 12 });

  const empresa = (x, nome, cor) => {
    s.grupo(x, 250, 500, 390, `Empresa ${nome}  (empresa_id = ${nome === "A" ? 1 : 2})`, { cor });
    s.caixa(x + 140, 290, 220, 66, "ADMIN", ["Usuários · perfis · permissões", "Só da própria empresa"], { cor: C.azul, tsize: 15 });
    s.caixa(x + 24, 410, 210, 76, "Perfis (modelos)", ["FINANCEIRO · OPERACIONAL ...", "conjunto de permissões"], { cor: C.verde });
    s.caixa(x + 266, 410, 210, 76, "Usuários", ["Financeiro · Operacional ...", "login único, senha BCrypt"], { cor: C.verde });
    s.seta([[x + 215, 356], [x + 215, 382], [x + 129, 382], [x + 129, 410]], { cor: "#2563eb" });
    s.seta([[x + 285, 356], [x + 285, 382], [x + 371, 382], [x + 371, 410]], { cor: "#2563eb" });
    s.seta([[x + 234, 448], [x + 266, 448]], { cor: "#16a34a", tracejado: true });
    s.caixa(x + 24, 516, 452, 104, "Dados de negócio", [`clientes · frota · contratos · medições · contas ...`, `toda linha com empresa_id = ${nome === "A" ? 1 : 2}`, "Permissão por módulo: módulo (ver) · :editar · :excluir"], { cor: C.cinza, lsize: 11 });
  };
  empresa(50, "A", C.azul);
  empresa(650, "B", C.laranja);
  s.seta([[540, 160], [540, 200], [300, 200], [300, 290]], { cor: "#7c3aed" });
  s.seta([[660, 160], [660, 200], [900, 200], [900, 290]], { cor: "#7c3aed" });
  s.rotulo(300, 222, "cria empresa + 1º ADMIN", { cor: "#4c1d95" });
  s.rotulo(900, 222, "cria empresa + 1º ADMIN", { cor: "#4c1d95" });
  s.add(`<line x1="600" y1="250" x2="600" y2="640" stroke="#dc2626" stroke-width="3" stroke-dasharray="10 6"/>`);
  s.rotulo(600, 450, "isolamento total", { cor: "#7f1d1d", size: 12 });
  s.caixa(50, 660, 1100, 44, "", [], { cor: C.amarelo, raio: 8 });
  s.texto(600, 687, "JWT: sub (usuário) · empresaId · perfil · permissões · exp (até 00:00)   —   ADMIN não cria ADMIN, não altera o próprio perfil e não se exclui", { size: 11.5, anchor: "middle", weight: 600 });
  s.salvar("03-hierarquia-usuarios.svg");
}

// ═════════ 4. Eventos Kafka ═════════
{
  const s = new Svg(1240, 700, "Comunicação entre serviços", "Kafka para eventos assíncronos · HTTP síncrono apenas para consultas pontuais");
  s.add(`<text x="170" y="86" font-size="12" font-weight="700" fill="#475569" text-anchor="middle">PRODUTORES</text>`);
  s.add(`<text x="620" y="86" font-size="12" font-weight="700" fill="#475569" text-anchor="middle">TÓPICOS KAFKA</text>`);
  s.add(`<text x="1070" y="86" font-size="12" font-weight="700" fill="#475569" text-anchor="middle">CONSUMIDORES</text>`);
  s.caixa(40, 100, 260, 120, "operacao-service", ["Aprovar medição:", "trava a linha (FOR UPDATE) → grava", "→ commit → publica o evento", "(nunca antes do commit)"], { cor: C.azul });
  s.caixa(40, 320, 260, 70, "iam-service", ["Empresa criada / inativada"], { cor: C.roxo });
  s.caixa(40, 440, 260, 90, "todos os serviços", ["Cada criar / editar / excluir /", "baixar / aprovar publica", "um evento de auditoria"], { cor: C.cinza });

  const topico = (y, nome, cor = C.laranja, tr = false) => s.caixa(470, y, 300, 46, nome, [], { cor, raio: 23, tracejado: tr, tsize: 13 });
  topico(104, "iloca.medicao.aprovada");
  topico(174, "iloca.medicao.retornada");
  topico(332, "iloca.empresas", C.laranja, true);
  topico(458, "iloca.auditoria");

  s.caixa(940, 100, 260, 130, "financeiro-service", ["Aprovada → conta a receber", "(contratante) ou despesas", "(parceiro / corretor)", "Retornada → remove lançamentos", "Idempotente (ignora duplicado)"], { cor: C.verde });
  s.caixa(940, 320, 260, 70, "demais serviços", ["(disponível para reagir)"], { cor: C.cinza, tracejado: true });
  s.caixa(940, 440, 260, 90, "auditoria-service", ["Grava a trilha com o empresa_id", "do evento · GET /auditoria", "(ADMIN vê só a própria empresa)"], { cor: C.amarelo });

  s.seta([[300, 126], [470, 126]], { cor: "#ea580c" });
  s.seta([[300, 196], [470, 196]], { cor: "#ea580c" });
  s.seta([[770, 126], [940, 126]], { cor: "#ea580c" });
  s.seta([[770, 196], [940, 196]], { cor: "#ea580c" });
  s.seta([[300, 355], [470, 355]], { cor: "#ea580c", tracejado: true });
  s.seta([[770, 355], [940, 355]], { cor: "#ea580c", tracejado: true });
  s.seta([[300, 481], [470, 481]], { cor: "#ea580c" });
  s.seta([[770, 481], [940, 481]], { cor: "#ea580c" });

  // HTTP síncrono
  s.seta([[170, 220], [170, 290], [1000, 290], [1000, 230]], { cor: "#2563eb", tracejado: true });
  s.rotulo(585, 284, "HTTP (somente leitura): GET /lancamentos-medicao/{id}/baixas — antes de retornar a medição", { cor: "#1e3a8a" });
  s.seta([[1200, 215], [1224, 215], [1224, 556], [240, 556], [240, 580]], { cor: "#2563eb", tracejado: true });
  s.caixa(40, 580, 400, 64, "iam-service  POST /auth/confirmar-senha", ["Acerto de saldo e ações sensíveis exigem a senha", "do próprio usuário, conferida no iam"], { cor: C.roxo, lsize: 10.5 });
  s.rotulo(740, 552, "HTTP: financeiro → iam (confirmar a senha do usuário)", { cor: "#1e3a8a" });

  s.caixa(40, 660, 1160, 30, "", [], { cor: C.branco, raio: 6 });
  s.add(`<line x1="60" y1="675" x2="110" y2="675" stroke="#ea580c" stroke-width="2.2"/>`);
  s.texto(118, 679, "evento Kafka (assíncrono, consistência eventual)", { size: 11 });
  s.add(`<line x1="450" y1="675" x2="500" y2="675" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="6 4"/>`);
  s.texto(508, 679, "chamada HTTP síncrona entre serviços (revalida o JWT)", { size: 11 });
  s.salvar("04-eventos-kafka.svg");
}

// ═════════ 5. Fluxo financeiro ═════════
{
  const s = new Svg(1240, 740, "Fluxo financeiro", "Estados e transições — só as ações de negócio alteram status, saldo e baixas (o CRUD genérico ignora esses campos)");
  s.texto(40, 90, "MEDIÇÃO  →  CONTAS A RECEBER  →  PREJUÍZO", { size: 12, weight: 700, fill: "#475569" });
  const est = (x, y, w, h, t, l, cor) => s.caixa(x, y, w, h, t, l, { cor, tsize: 12.5, lsize: 10.5 });
  est(40, 110, 160, 64, "Medição", ["aguardando"], C.azul);
  est(290, 110, 160, 64, "Medição", ["aprovada"], C.azul);
  est(540, 110, 180, 64, "Conta a receber", ["pendente"], C.verde);
  est(840, 110, 180, 64, "Conta a receber", ["paga  (saldo +)"], C.verde);
  est(540, 236, 180, 54, "Remarcada", ["novo vencimento · pode receber"], C.verde);
  est(540, 340, 180, 54, "Atrasada", ["sai do fluxo · pode ser recebida"], C.vermelho);
  est(540, 450, 180, 64, "Prejuízo", ["aberto"], C.vermelho);
  est(840, 450, 220, 64, "Prejuízo negociado", ["+ parcelas pendentes"], C.laranja);
  est(1090, 340, 130, 64, "Prejuízo", ["recebido"], C.verde);

  s.seta([[200, 132], [290, 132]], { cor: "#2563eb" }); s.rotulo(245, 124, "aprovar", {});
  s.seta([[290, 160], [270, 190], [220, 190], [200, 160]], { cor: "#64748b", tracejado: true }); s.rotulo(245, 206, "retornar (sem baixa)", {});
  s.seta([[450, 142], [540, 142]], { cor: "#ea580c" }); s.rotulo(495, 134, "evento", { cor: "#7c2d12" });
  s.seta([[720, 132], [840, 132]], { cor: "#16a34a" }); s.rotulo(780, 124, "receber", {});
  s.seta([[840, 160], [720, 160]], { cor: "#64748b", tracejado: true }); s.rotulo(780, 178, "estornar (saldo −)", {});
  s.seta([[630, 174], [630, 236]], { cor: "#16a34a" }); s.rotulo(630, 212, "remarcar", {});
  s.seta([[700, 174], [700, 216], [760, 216], [760, 365], [720, 365]], { cor: "#dc2626" }); s.rotulo(775, 300, "atrasar (motivo)", { anchor: "start" });
  s.seta([[630, 394], [630, 450]], { cor: "#dc2626" }); s.rotulo(630, 428, "gera prejuízo", {});
  s.seta([[720, 482], [840, 482]], { cor: "#ea580c" }); s.rotulo(780, 474, "negociar", {});
  s.seta([[1060, 482], [1155, 482], [1155, 404]], { cor: "#16a34a" }); s.rotulo(1158, 436, "parcelas pagas", { anchor: "start" });

  s.add(`<line x1="40" y1="560" x2="1200" y2="560" stroke="#cbd5e1" stroke-width="1.5"/>`);
  s.texto(40, 590, "DESPESAS  ↔  CONTA BANCÁRIA", { size: 12, weight: 700, fill: "#475569" });
  est(40, 610, 180, 64, "Despesa", ["pendente (parcelada)"], C.azul);
  est(330, 610, 180, 64, "Despesa", ["paga  (saldo −)"], C.verde);
  s.seta([[220, 632], [330, 632]], { cor: "#16a34a" }); s.rotulo(275, 624, "baixar", {});
  s.seta([[330, 660], [220, 660]], { cor: "#64748b", tracejado: true }); s.rotulo(275, 678, "estornar", {});
  s.caixa(600, 590, 600, 120, "Conta bancária — todo movimento de saldo", ["SELECT ... FOR UPDATE: baixas simultâneas na mesma conta não corrompem o saldo", "Cada movimentação grava saldo anterior e saldo novo (somente leitura)", "Acerto manual de saldo: exige motivo + senha do próprio usuário (confirmada no iam)", "Estornos exigem motivo (mín. 5 caracteres) e ficam na auditoria"], { cor: C.cinza, centro: false, lsize: 11 });
  s.salvar("05-fluxo-financeiro.svg");
}

// ═════════ 6. Modelo de dados ═════════
{
  const s = new Svg(1240, 790, "Modelo de dados por serviço", "Cada serviço é dono das suas tabelas; toda tabela de negócio tem empresa_id NOT NULL");
  const card = (x, y, w, titulo, tabelas, cor, cols = 1) => {
    const linhas = Math.ceil(tabelas.length / cols);
    const h = 44 + linhas * 18 + 12;
    s.caixa(x, y, w, h, titulo, [], { cor, centro: false, tsize: 13 });
    tabelas.forEach((t, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      s.texto(x + 14 + c * (w - 20) / cols, y + 48 + r * 18, "▪ " + t, { size: 11, fill: "#334155" });
    });
    return h;
  };
  card(30, 80, 380, "iam-service  ·  iloca_iam", ["empresas  (tenants)", "usuarios  (FK → empresas)", "perfis  (FK → empresas)", "login_tentativas"], C.roxo);
  card(30, 230, 380, "comercial-service  ·  iloca_comercial", ["propostas", "proposta_frases", "tabelas_precos", "prazos", "contratos", "contrato_equipamentos  → contratos", "sequencias"], C.azul);
  card(30, 440, 380, "alertas · auditoria", ["alertas: pendencias_manuais, sequencias", "auditoria: auditoria  (empresa_id, usuário, ação, módulo)"], C.amarelo);
  card(430, 80, 380, "cadastros-service  ·  iloca_cadastros", ["clientes", "parceiros", "funcionarios", "equipamentos", "equipamento_fotos  → equipamentos", "implementos", "estoque", "estoque_movimentacoes  → estoque", "pneus", "pneus_historico  → pneus", "romaneios", "romaneio_itens  → romaneios, pneus", "pneu_pendencias", "checklists", "checklist_itens  → checklists", "configuracoes", "sequencias"], C.azul);
  card(830, 80, 380, "operacao-service  ·  iloca_operacao", ["medicoes", "mobilizacoes", "manutencoes", "revisoes", "vendas", "venda_itens  → vendas", "nfs", "nf_itens  → nfs", "seguros", "tratativas", "sequencias"], C.azul);
  card(830, 350, 380, "financeiro-service  ·  iloca_financeiro", ["despesas", "contas_receber", "contas_bancarias", "movimentacoes_bancarias  → contas_bancarias", "investimentos", "ajudas_motorista", "prejuizos", "sequencias"], C.verde);
  s.caixa(430, 480, 380, 150, "Regras do modelo", ["empresa_id NOT NULL + índice em toda tabela", "Itens → pai com ON DELETE CASCADE", "Numeração por empresa: MED-000001, DESP-…", "Datas/valores: DATE, TIMESTAMP, NUMERIC(p,s)", "Colunas JSON ficam em TEXT"], { cor: C.cinza, centro: false, lsize: 11 });
  s.caixa(30, 560, 380, 100, "Entre serviços não há JOIN", ["cliente_id em contrato, medicao_id em conta a", "receber etc. são apenas ids; a sincronização", "acontece por eventos Kafka"], { cor: C.vermelho, centro: false, lsize: 11 });
  s.caixa(30, 690, 1180, 80, "Migrations (Flyway)", ["Cada serviço tem src/main/resources/db/migration/V1__schema.sql, gerado de tools/gerar-servicos.mjs a partir do modelo legado (somente a estrutura — nenhum dado foi migrado).", "hbm2ddl = none: o banco só muda por migration versionada."], { cor: C.azul, lsize: 11.5 });
  s.salvar("06-modelo-de-dados.svg");
}
console.log("SVGs gerados em", saida);
