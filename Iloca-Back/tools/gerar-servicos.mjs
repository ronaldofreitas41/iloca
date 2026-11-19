// Gera, a partir do schema.prisma legado, o CRUD multiempresa de cada serviço no padrão:
//   common/<entidade>/{Entidade, EntidadeRequestDTO, EntidadeResponseDTO}, repositories, services, controllers
// e a migration Flyway V1 de cada serviço (PostgreSQL).
//
// Uso: node tools/gerar-servicos.mjs <caminho/schema.prisma>
// Entidades com regra de negócio (iam, financeiro, auditoria) têm código escrito à mão por cima desta base.
import fs from "node:fs";
import path from "node:path";

const schemaPath = process.argv[2];
if (!schemaPath) throw new Error("Informe o caminho do schema.prisma");
const raiz = path.resolve(import.meta.dirname, "..");

/**
 * protegidos: campos que NUNCA vêm do request (só mudam por ações de negócio: aprovar, baixar, movimentar...).
 * protegidosEdicao: aceitos só na criação (ex.: saldo inicial); a edição genérica não os altera.
 * servico -> tabelas. Campos: classe, recurso (permissão), numeracao [campo, prefixo], refs {campo: tabela-pai}, leitura */
const SERVICOS = {
  cadastros: {
    clientes: { classe: "Cliente", recurso: "clientes" },
    parceiros: { classe: "Parceiro", recurso: "parceiros" },
    funcionarios: { classe: "Funcionario", recurso: "funcionarios" },
    equipamentos: { classe: "Equipamento", recurso: "frota" },
    equipamento_fotos: { classe: "EquipamentoFoto", recurso: "frota", refs: { equipamento_id: "equipamentos" } },
    implementos: { classe: "Implemento", recurso: "frota", numeracao: ["numero", "IMP"], refs: { equipamento_id: "equipamentos" } },
    estoque: { classe: "EstoqueItem", recurso: "estoque", protegidosEdicao: ["quantidade"] },
    estoque_movimentacoes: { classe: "EstoqueMovimentacao", recurso: "estoque", leitura: true, refs: { estoque_id: "estoque" } },
    pneus: { classe: "Pneu", recurso: "pneus", numeracao: ["codigo", "PNE"] },
    pneus_historico: { classe: "PneuHistorico", recurso: "pneus", leitura: true, refs: { pneu_id: "pneus" } },
    romaneios: { classe: "Romaneio", recurso: "pneus", numeracao: ["numero", "ROM"] },
    romaneio_itens: { classe: "RomaneioItem", recurso: "pneus", refs: { romaneio_id: "romaneios", pneu_id: "pneus" } },
    pneu_pendencias: { classe: "PneuPendencia", recurso: "pneus" },
    checklists: { classe: "Checklist", recurso: "checklist" },
    checklist_itens: { classe: "ChecklistItem", recurso: "checklist", refs: { checklist_id: "checklists" } },
    configuracoes: { classe: "Configuracao", recurso: "configuracoes", semCampos: ["empresa_id"] },
  },
  comercial: {
    propostas: { classe: "Proposta", recurso: "propostas" },
    proposta_frases: { classe: "PropostaFrase", recurso: "propostas" },
    tabelas_precos: { classe: "TabelaPreco", recurso: "propostas" },
    prazos: { classe: "Prazo", recurso: "propostas" },
    contratos: { classe: "Contrato", recurso: "contratos" },
    contrato_equipamentos: { classe: "ContratoEquipamento", recurso: "contratos", refs: { contrato_id: "contratos" } },
  },
  operacao: {
    medicoes: { classe: "Medicao", recurso: "medicoes", protegidos: ["status", "aprovado_em", "aprovado_por", "valor_original"], numeracao: ["numero", "MED"] },
    mobilizacoes: { classe: "Mobilizacao", recurso: "mobilizacao", numeracao: ["numero", "MOB"] },
    manutencoes: { classe: "Manutencao", recurso: "manutencao" },
    revisoes: { classe: "Revisao", recurso: "acomp_revisao" },
    vendas: { classe: "Venda", recurso: "venda_avaria", numeracao: ["numero", "VD"] },
    venda_itens: { classe: "VendaItem", recurso: "venda_avaria", refs: { venda_id: "vendas" } },
    nfs: { classe: "Nf", recurso: "nf_e" },
    nf_itens: { classe: "NfItem", recurso: "nf_e", refs: { nota_fiscal_id: "nfs" } },
    seguros: { classe: "Seguro", recurso: "seguro", numeracao: ["numero", "SEG"] },
    tratativas: { classe: "Tratativa", recurso: "tratativas" },
  },
  financeiro: {
    despesas: { classe: "Despesa", recurso: "contas_pagar", protegidos: ["status_disp", "valor_pago", "data_pagamento", "conta_banco_id", "conta_banco"], numeracao: ["num_desp", "DESP"] },
    contas_receber: { classe: "ContaReceber", recurso: "contas_receber", protegidos: ["status", "data_recebimento", "conta_banco_id", "prejuizo_id", "vencimento_original", "medicao_id"], numeracao: ["numero", "REC"] },
    contas_bancarias: { classe: "ContaBancaria", recurso: "fluxo", protegidosEdicao: ["saldo"] },
    movimentacoes_bancarias: { classe: "MovimentacaoBancaria", recurso: "fluxo", leitura: true, refs: { conta_id: "contas_bancarias" } },
    investimentos: { classe: "Investimento", recurso: "fluxo" },
    ajudas_motorista: { classe: "AjudaMotorista", recurso: "ajudas_motoristas", numeracao: ["numero", "AJU"] },
    prejuizos: { classe: "Prejuizo", recurso: "prejuizos", protegidos: ["status", "negociado_em", "conta_receber_id"], numeracao: ["numero", "PRJ"] },
  },
  alertas: {
    pendencias_manuais: { classe: "PendenciaManual", recurso: "pendencias" },
  },
};

// ───────── parser do schema.prisma ─────────
const fonte = fs.readFileSync(schemaPath, "utf8");
const modelos = {};
const nomesModelos = new Set([...fonte.matchAll(/^model\s+(\w+)/gm)].map((m) => m[1]));
const enums = new Set([...fonte.matchAll(/^enum\s+(\w+)/gm)].map((m) => m[1]));
for (const m of fonte.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) {
  const campos = [];
  const indices = [];
  for (const linha of m[2].split("\n")) {
    const l = linha.trim();
    if (!l || l.startsWith("//")) continue;
    if (l.startsWith("@@index")) {
      const cols = l.match(/\[([^\]]+)\]/)[1].split(",").map((c) => c.trim());
      indices.push(cols);
      continue;
    }
    if (l.startsWith("@@")) continue;
    const f = l.match(/^(\w+)\s+(\w+)(\[\])?(\?)?\s*(.*)$/);
    if (!f) continue;
    const [, nome, tipo, lista, opcional, attrs] = f;
    if (lista || nomesModelos.has(tipo)) continue; // relação
    const db = attrs.match(/@db\.(\w+)(?:\(([^)]*)\))?/);
    const def = attrs.match(/@default\((.+?)\)(?=\s|$|@)/);
    const map = attrs.match(/@map\("([^"]+)"\)/);
    campos.push({
      nome,
      tipo: enums.has(tipo) ? "String" : tipo,
      opcional: !!opcional,
      id: /@id\b/.test(attrs),
      unico: /@unique\b/.test(attrs),
      db: db ? db[1] : null,
      dbArgs: db && db[2] ? db[2].split(",").map((x) => x.trim()) : [],
      padrao: def ? def[1] : null,
      mapa: map ? map[1] : null,
    });
  }
  modelos[m[1]] = { campos, indices };
}

// ───────── utilidades ─────────
const semAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const snake = (s) => semAcento(s).replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
const camel = (s) => {
  const c = s.includes("_") ? s.toLowerCase().replace(/_([a-z0-9])/g, (_, x) => x.toUpperCase()) : s;
  return c.charAt(0).toLowerCase() + c.slice(1);
};
const pascal = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const RESERVADAS = new Set(["class", "default", "package", "import", "new", "this", "case", "switch", "final", "static", "void", "long", "int", "short", "byte", "char", "float", "double", "boolean", "do", "if", "else", "for", "while", "return", "try", "catch", "throw", "throws", "public", "private", "protected", "abstract", "interface", "enum", "extends", "implements", "instanceof", "super", "synchronized", "volatile", "transient", "native", "assert", "break", "continue", "goto", "const", "null", "true", "false"]);

function descreverCampo(tabela, cfg, c) {
  const empresaEmitente = c.nome === "empresa_id" || c.nome === "empresaId";
  const api = c.nome === "empresa_id" ? "empresa_emitente_id" : c.nome;
  let java = empresaEmitente ? "empresaEmitenteId" : camel(c.nome);
  if (RESERVADAS.has(java)) java += "_";
  const coluna = empresaEmitente ? "empresa_emitente_id" : snake(c.mapa ?? c.nome);
  const t = c.db === "Date" ? "Date" : c.tipo;
  let sql, jt;
  switch (t) {
    case "BigInt": sql = "BIGINT"; jt = "Long"; break;
    case "Int": sql = c.db === "TinyInt" ? "SMALLINT" : "INTEGER"; jt = "Integer"; break;
    case "Boolean": sql = "BOOLEAN"; jt = "Boolean"; break;
    case "Decimal": sql = `NUMERIC(${c.dbArgs[0] ?? 14},${c.dbArgs[1] ?? 2})`; jt = "BigDecimal"; break;
    case "Date": sql = "DATE"; jt = "LocalDate"; break;
    case "DateTime": sql = "TIMESTAMP"; jt = "LocalDateTime"; break;
    case "Json": sql = "TEXT"; jt = "Json"; break;
    default: // String
      if (c.db === "VarChar") sql = `VARCHAR(${c.dbArgs[0]})`;
      else sql = "TEXT";
      jt = "String";
  }
  const identidade = c.id && /autoincrement/.test(c.padrao ?? "");
  const obrigatorio = !c.opcional && !c.id && c.padrao === null;
  // valor inicial equivalente ao DEFAULT do banco (o Hibernate envia null explicitamente)
  let inicial = null;
  let sqlDefault = null;
  if (c.padrao && !identidade) {
    const p = c.padrao;
    if (p === "now()") {
      inicial = jt === "LocalDate" ? "LocalDate.now()" : "LocalDateTime.now()";
      sqlDefault = "now()";
    } else if (/^"/.test(p) && jt === "String") {
      inicial = p; sqlDefault = `'${p.slice(1, -1).replace(/'/g, "''")}'`;
    } else if (p === "true" || p === "false") {
      inicial = p; sqlDefault = p.toUpperCase();
    } else if (/^-?[\d.]+$/.test(p)) {
      sqlDefault = p;
      inicial = jt === "BigDecimal" ? `new BigDecimal("${p}")` : jt === "Long" ? `${p}L` : jt === "Integer" ? `${Math.trunc(Number(p))}` : null;
    } else if (/^\w+$/.test(p) && jt === "String") {
      inicial = `"${p}"`; sqlDefault = `'${p}'`;
    }
  }
  return { api, java, coluna, jt, sql, id: c.id, identidade, obrigatorio, opcional: c.opcional, inicial, sqlDefault, unico: c.unico, tamanho: c.dbArgs[0] };
}

function campos(tabela, cfg) {
  const modelo = modelos[`mh3_${tabela}`];
  if (!modelo) throw new Error(`Tabela ausente no schema: ${tabela}`);
  const lista = modelo.campos
    .filter((c) => !(cfg.semCampos ?? []).includes(c.nome))
    .map((c) => descreverCampo(tabela, cfg, c));
  const id = lista.find((c) => c.id);
  return { id, dados: lista.filter((c) => !c.id), indices: modelo.indices };
}

// ───────── geração ─────────
const cab = (svc, pacote, imports) => `package br.com.iloca.${svc}.${pacote};\n\n${imports.map((i) => `import ${i};`).join("\n")}\n\n`;
const hifen = (t) => t.replace(/_/g, "-");
const prefixo = (t) => t.toUpperCase();

function gerarEntidade(svc, tabela, cfg, d) {
  const pk = `common.${cfg.classe.toLowerCase()}`;
  const tipos = new Set(d.dados.map((c) => c.jt).concat(d.id.jt));
  const imports = ["br.com.iloca.shared.tenant.TenantEntity", "jakarta.persistence.*", "lombok.Getter", "lombok.NoArgsConstructor", "lombok.Setter"];
  if (tipos.has("BigDecimal")) imports.push("java.math.BigDecimal");
  if (tipos.has("LocalDate")) imports.push("java.time.LocalDate");
  if (tipos.has("LocalDateTime")) imports.push("java.time.LocalDateTime");
  const tn = (c) => (c.jt === "Json" ? "String" : c.jt);
  const linhas = [];
  linhas.push(`    @Id${d.id.identidade ? "\n    @GeneratedValue(strategy = GenerationType.IDENTITY)" : ""}\n    @Column(name = "id")\n    private ${tn(d.id)} id;\n`);
  for (const c of d.dados) {
    const col = [`name = "${c.coluna}"`];
    if (c.jt === "String" && c.tamanho && c.sql.startsWith("VARCHAR")) col.push(`length = ${c.tamanho}`);
    if (c.jt === "String" && c.sql === "TEXT") col.push(`columnDefinition = "text"`);
    if (c.jt === "Json") col.push(`columnDefinition = "text"`);
    if (c.jt === "BigDecimal") { const m = c.sql.match(/\((\d+),(\d+)\)/); col.push(`precision = ${m[1]}`, `scale = ${m[2]}`); }
    if (c.obrigatorio) col.push("nullable = false");
    linhas.push(`    @Column(${col.join(", ")})\n    private ${tn(c)} ${c.java}${c.inicial ? ` = ${c.inicial}` : ""};\n`);
  }
  const atualizado = d.dados.find((c) => c.coluna === "atualizado_em" && c.jt === "LocalDateTime");
  const tocar = atualizado ? `\n    @PreUpdate\n    void tocarAtualizadoEm() {\n        this.${atualizado.java} = LocalDateTime.now();\n    }\n` : "";
  return cab(svc, pk, imports) + `@Entity\n@Table(name = "${tabela}")\n@Getter\n@Setter\n@NoArgsConstructor\npublic class ${cfg.classe} extends TenantEntity {\n\n${linhas.join("\n")}${tocar}}\n`;
}

function gerarRequest(svc, cfg, d) {
  const pk = `common.${cfg.classe.toLowerCase()}`;
  const comps = d.dados.map((c) => {
    const t = c.jt === "String" ? "String" : "Object";
    return `        @JsonProperty("${c.api}") ${t} ${c.java}`;
  });
  return cab(svc, pk, ["com.fasterxml.jackson.annotation.JsonProperty", "io.micronaut.serde.annotation.Serdeable"])
    + `/** Corpo de criação/edição. Campos ausentes não alteram o registro; empresa_id nunca é aceito do cliente. */\n@Serdeable\npublic record ${cfg.classe}RequestDTO(\n${comps.join(",\n")}) {}\n`;
}

function gerarResponse(svc, cfg, d) {
  const pk = `common.${cfg.classe.toLowerCase()}`;
  const tipos = new Set(d.dados.map((c) => c.jt));
  const imports = ["com.fasterxml.jackson.annotation.JsonProperty", "io.micronaut.serde.annotation.Serdeable"];
  if (tipos.has("BigDecimal")) imports.push("java.math.BigDecimal");
  if (tipos.has("LocalDate")) imports.push("java.time.LocalDate");
  if (tipos.has("LocalDateTime")) imports.push("java.time.LocalDateTime");
  const comps = [`        @JsonProperty("id") ${d.id.jt} id`].concat(
    d.dados.map((c) => `        @JsonProperty("${c.api}") ${c.jt === "Json" ? "Object" : c.jt} ${c.java}`));
  return cab(svc, pk, imports) + `@Serdeable\npublic record ${cfg.classe}ResponseDTO(\n${comps.join(",\n")}) {}\n`;
}

function gerarRepository(svc, cfg, d) {
  return cab(svc, "repositories", [`br.com.iloca.${svc}.common.${cfg.classe.toLowerCase()}.${cfg.classe}`, "br.com.iloca.shared.tenant.TenantRepository", "io.micronaut.data.annotation.Repository"])
    + `@Repository\npublic interface ${cfg.classe}Repository extends TenantRepository<${cfg.classe}, ${d.id.jt}> {}\n`;
}

function gerarService(svc, tabela, cfg, d, todas) {
  const C = cfg.classe;
  const pkg = `br.com.iloca.${svc}.common.${C.toLowerCase()}`;
  const temJson = d.dados.some((c) => c.jt === "Json");
  const imports = [`${pkg}.${C}`, `${pkg}.${C}RequestDTO`, `${pkg}.${C}ResponseDTO`, `br.com.iloca.${svc}.repositories.${C}Repository`,
    "br.com.iloca.shared.crud.CrudService", "br.com.iloca.shared.error.ApiException", "br.com.iloca.shared.kafka.Auditor",
    "br.com.iloca.shared.security.Sessao", "br.com.iloca.shared.util.Conv", "jakarta.inject.Singleton"];
  if (temJson) imports.push("br.com.iloca.shared.util.Json");
  if (cfg.numeracao) imports.push("br.com.iloca.shared.sequence.SequenciaService");
  if (d.id.jt === "String") imports.push("br.com.iloca.shared.util.Ids");
  const refs = Object.entries(cfg.refs ?? {});
  const paisUsados = [...new Set(refs.map(([, t]) => t))];
  for (const p of paisUsados) {
    const pc = todas[p];
    imports.push(`br.com.iloca.${svc}.repositories.${pc.classe}Repository`);
  }
  const campoRepo = (t) => `repo${todas[t].classe}`;
  const decl = [];
  const params = [`${C}Repository repository`, "Auditor auditor"];
  if (temJson) { decl.push("    private final Json json;"); params.push("Json json"); }
  if (cfg.numeracao) { decl.push("    private final SequenciaService sequencias;"); params.push("SequenciaService sequencias"); }
  for (const p of paisUsados) { decl.push(`    private final ${todas[p].classe}Repository ${campoRepo(p)};`); params.push(`${todas[p].classe}Repository ${campoRepo(p)}`); }
  const atrib = [];
  if (temJson) atrib.push("        this.json = json;");
  if (cfg.numeracao) atrib.push("        this.sequencias = sequencias;");
  for (const p of paisUsados) atrib.push(`        this.${campoRepo(p)} = ${campoRepo(p)};`);

  const g = (c) => `entidade.get${pascal(c.java)}()`;
  const aplicar = d.dados.filter((c) => !(cfg.protegidos ?? []).includes(c.coluna)).map((c) => {
    const r = `r.${c.java}()`;
    let conv;
    switch (c.jt) {
      case "String": conv = r; break;
      case "Json": conv = `json.paraTexto(${r})`; break;
      case "BigDecimal": conv = `Conv.decimal(${r}, "${c.api}")`; break;
      case "Long": conv = `Conv.longo(${r}, "${c.api}")`; break;
      case "Integer": conv = `Conv.inteiro(${r}, "${c.api}")`; break;
      case "Boolean": conv = `Conv.bool(${r})`; break;
      case "LocalDate": conv = `Conv.data(${r}, "${c.api}")`; break;
      case "LocalDateTime": conv = `Conv.dataHora(${r}, "${c.api}")`; break;
    }
    // "" em campo textual limpa o valor; ausente (null) não altera
    const soCriacao = (cfg.protegidosEdicao ?? []).includes(c.coluna) ? "entidade.getId() == null && " : "";
    return `        if (${soCriacao}${r} != null) entidade.set${pascal(c.java)}(${conv});`;
  });
  const responder = [`entidade.getId()`].concat(d.dados.map((c) => c.jt === "Json" ? `json.paraObjeto(entidade.get${pascal(c.java)}())` : `entidade.get${pascal(c.java)}()`));

  const validar = [];
  if (d.id.jt === "String") validar.push("        entidade.setId(Ids.novo());");
  for (const c of d.dados.filter((x) => x.obrigatorio)) {
    validar.push(c.jt === "String"
      ? `        if (${g(c)} == null || ${g(c)}.isBlank()) throw ApiException.invalido("Informe o campo ${c.api}.");`
      : `        if (${g(c)} == null) throw ApiException.invalido("Informe o campo ${c.api}.");`);
  }
  if (cfg.numeracao) {
    const [campo, pref] = cfg.numeracao;
    const jc = camel(campo);
    validar.push(`        if (entidade.get${pascal(jc)}() == null || entidade.get${pascal(jc)}().isBlank()) {\n            entidade.set${pascal(jc)}(sequencias.proximo(entidade.getEmpresaId(), "${pref}"));\n        }`);
  }
  const vinculos = refs.map(([campo, t]) => {
    const j = pascal(d.dados.find((c) => c.coluna === campo).java);
    return `        if (entidade.get${j}() != null) {\n            ${campoRepo(t)}.findByIdAndEmpresaId(entidade.get${j}(), entidade.getEmpresaId())\n                    .orElseThrow(() -> ApiException.invalido("Vínculo inválido: ${campo}."));\n        }`;
  });
  const resumoCampo = d.dados.find((c) => ["nome", "descricao", "numero", "num_desp", "placa", "titulo", "cliente"].includes(c.coluna) && c.jt === "String");

  return cab(svc, "services", imports) + `@Singleton
public class ${C}Service extends CrudService<${C}, ${d.id.jt}, ${C}RequestDTO, ${C}ResponseDTO> {

${decl.join("\n")}${decl.length ? "\n" : ""}
    public ${C}Service(${params.join(", ")}) {
        super(repository, auditor, "${cfg.recurso}");
${atrib.join("\n")}
    }

    @Override
    protected ${C} nova() {
        return new ${C}();
    }

    @Override
    protected void aplicar(${C} entidade, ${C}RequestDTO r) {
${aplicar.join("\n")}
    }

    @Override
    protected ${C}ResponseDTO responder(${C} entidade) {
        return new ${C}ResponseDTO(${responder.join(",\n                ")});
    }

    @Override
    protected ${d.id.jt} idDe(${C} entidade) {
        return entidade.getId();
    }
${resumoCampo ? `
    @Override
    protected String resumo(${C} entidade) {
        return "${C} " + entidade.getId() + " - " + entidade.get${pascal(resumoCampo.java)}();
    }
` : ""}
    @Override
    protected void antesDeCriar(${C} entidade, ${C}RequestDTO r, Sessao sessao) {
${validar.join("\n")}
${vinculos.join("\n")}
    }
${vinculos.length ? `
    @Override
    protected void antesDeAtualizar(${C} entidade, ${C}RequestDTO r, Sessao sessao) {
${vinculos.join("\n")}
    }
` : ""}}
`;
}

function gerarController(svc, tabela, cfg, d) {
  const C = cfg.classe;
  const pkg = `br.com.iloca.${svc}.common.${C.toLowerCase()}`;
  const idT = d.id.jt;
  const imports = [`${pkg}.${C}RequestDTO`, `${pkg}.${C}ResponseDTO`, `br.com.iloca.${svc}.services.${C}Service`, "br.com.iloca.shared.crud.Pagina",
    "br.com.iloca.shared.security.Sessao", "io.micronaut.http.annotation.*", "io.micronaut.security.authentication.Authentication", "io.swagger.v3.oas.annotations.tags.Tag"];
  if (!cfg.leitura) imports.push("br.com.iloca.shared.crud.Mensagem", "io.micronaut.http.HttpStatus");
  const escrita = cfg.leitura ? "" : `
    @Post
    @Status(HttpStatus.CREATED)
    public ${C}ResponseDTO criar(Authentication auth, @Body ${C}RequestDTO body) {
        return service.criar(Sessao.de(auth), body);
    }

    @Put("/{id}")
    public ${C}ResponseDTO atualizar(Authentication auth, @PathVariable ${idT} id, @Body ${C}RequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Patch("/{id}")
    public ${C}ResponseDTO editar(Authentication auth, @PathVariable ${idT} id, @Body ${C}RequestDTO body) {
        return service.atualizar(Sessao.de(auth), id, body);
    }

    @Delete("/{id}")
    public Mensagem excluir(Authentication auth, @PathVariable ${idT} id) {
        service.excluir(Sessao.de(auth), id);
        return new Mensagem("Registro excluído com sucesso.");
    }
`;
  return cab(svc, "controllers", imports) + `@Controller("/${hifen(tabela)}")
@Tag(name = "${C}")
public class ${C}Controller {

    private final ${C}Service service;

    public ${C}Controller(${C}Service service) {
        this.service = service;
    }

    @Get
    public Pagina<${C}ResponseDTO> listar(Authentication auth) {
        return new Pagina<>(service.listar(Sessao.de(auth)), 1);
    }

    @Get("/{id}")
    public ${C}ResponseDTO buscar(Authentication auth, @PathVariable ${idT} id) {
        return service.buscar(Sessao.de(auth), id);
    }
${escrita}}
`;
}

function gerarMigration(svc, tabelas) {
  const ordem = [];
  const visitar = (t) => {
    if (ordem.includes(t)) return;
    for (const pai of Object.values(tabelas[t].refs ?? {})) visitar(pai);
    ordem.push(t);
  };
  Object.keys(tabelas).forEach(visitar);
  let sql = `-- Schema do ${svc}-service (PostgreSQL). Gerado por tools/gerar-servicos.mjs a partir do modelo legado.\n-- Toda tabela de negócio tem empresa_id NOT NULL: isolamento multiempresa.\n\n`;
  sql += `CREATE TABLE sequencias (\n    empresa_id BIGINT NOT NULL,\n    nome       VARCHAR(60) NOT NULL,\n    ultimo     BIGINT NOT NULL DEFAULT 0,\n    PRIMARY KEY (empresa_id, nome)\n);\n\n`;
  const posfixo = [];
  for (const t of ordem) {
    const cfg = tabelas[t];
    const d = campos(t, cfg);
    const cols = [`    id ${d.id.identidade ? "BIGINT GENERATED BY DEFAULT AS IDENTITY" : d.id.sql} PRIMARY KEY`, "    empresa_id BIGINT NOT NULL"];
    for (const c of d.dados) {
      cols.push(`    ${c.coluna} ${c.sql}${c.obrigatorio ? " NOT NULL" : ""}${c.sqlDefault ? ` DEFAULT ${c.sqlDefault}` : ""}`);
    }
    for (const [campo, pai] of Object.entries(cfg.refs ?? {})) {
      cols.push(`    CONSTRAINT fk_${t}_${campo} FOREIGN KEY (${campo}) REFERENCES ${pai}(id) ON DELETE CASCADE`);
    }
    sql += `CREATE TABLE ${t} (\n${cols.join(",\n")}\n);\n`;
    sql += `CREATE INDEX idx_${t}_empresa ON ${t} (empresa_id);\n`;
    for (const c of d.dados.filter((x) => x.unico)) sql += `CREATE UNIQUE INDEX uk_${t}_${c.coluna} ON ${t} (empresa_id, ${c.coluna});\n`;
    for (const campo of Object.keys(cfg.refs ?? {})) sql += `CREATE INDEX idx_${t}_${campo} ON ${t} (empresa_id, ${campo});\n`;
    d.indices.forEach((cols2, i) => {
      const nomes = cols2.map((n) => {
        const f = d.dados.find((c) => c.api === n || c.java === n);
        return f ? f.coluna : null;
      });
      if (nomes.every(Boolean) && !(nomes.length === 1 && cfg.refs?.[nomes[0]])) sql += `CREATE INDEX idx_${t}_i${i + 1} ON ${t} (empresa_id, ${nomes.join(", ")});\n`;
    });
    if (t === "configuracoes") sql += `CREATE UNIQUE INDEX uk_configuracoes_chave ON configuracoes (empresa_id, chave);\n`;
    sql += "\n";
  }
  return sql + posfixo.join("");
}

// ───────── escrita ─────────
const escrever = (arq, conteudo) => {
  fs.mkdirSync(path.dirname(arq), { recursive: true });
  fs.writeFileSync(arq, conteudo);
};
let total = 0;
for (const [svc, tabelas] of Object.entries(SERVICOS)) {
  const base = path.join(raiz, `${svc}-service/src/main/java/br/com/iloca/${svc}`);
  for (const [tabela, cfg] of Object.entries(tabelas)) {
    const d = campos(tabela, cfg);
    const dirEnt = path.join(base, "common", cfg.classe.toLowerCase());
    escrever(path.join(dirEnt, `${cfg.classe}.java`), gerarEntidade(svc, tabela, cfg, d));
    escrever(path.join(dirEnt, `${cfg.classe}RequestDTO.java`), gerarRequest(svc, cfg, d));
    escrever(path.join(dirEnt, `${cfg.classe}ResponseDTO.java`), gerarResponse(svc, cfg, d));
    escrever(path.join(base, "repositories", `${cfg.classe}Repository.java`), gerarRepository(svc, cfg, d));
    escrever(path.join(base, "services", `${cfg.classe}Service.java`), gerarService(svc, tabela, cfg, d, tabelas));
    escrever(path.join(base, "controllers", `${cfg.classe}Controller.java`), gerarController(svc, tabela, cfg, d));
    total += 6;
  }
  escrever(path.join(raiz, `${svc}-service/src/main/resources/db/migration/V1__schema.sql`), gerarMigration(svc, tabelas));
}
console.log(`${total} arquivos Java + ${Object.keys(SERVICOS).length} migrations gerados`);
