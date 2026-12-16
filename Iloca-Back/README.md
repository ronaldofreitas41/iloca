# Iloca — Backend

Backend em **microsserviços** do sistema de gestão Iloca, usado por empresas que alugam equipamentos e veículos:
propostas, contratos, medições por placa, frota (equipamentos, implementos, pneus, estoque, manutenção), financeiro
(contas a pagar e a receber, contas bancárias, prejuízos) e auditoria.

O sistema é **multiempresa**: cada empresa cliente tem seus próprios usuários e dados, completamente isolados.

**Stack:** Java 25 · Micronaut 5 · PostgreSQL 16 (Flyway) · Apache Kafka · JWT (HS256) · Swagger/OpenAPI · Maven multi-módulo

## Sumário
1. [Arquitetura](#1-arquitetura)
2. [Serviços](#2-serviços)
3. [Multiempresa e ciclo de uma requisição](#3-multiempresa-e-ciclo-de-uma-requisição)
4. [Usuários, perfis e permissões](#4-usuários-perfis-e-permissões)
5. [Comunicação entre serviços (Kafka e HTTP)](#5-comunicação-entre-serviços-kafka-e-http)
6. [Fluxo financeiro](#6-fluxo-financeiro)
7. [Modelo de dados](#7-modelo-de-dados)
8. [Estrutura do código](#8-estrutura-do-código)
9. [Como executar](#9-como-executar)
10. [Testes ponta a ponta](#10-testes-ponta-a-ponta)
11. [Diferenças em relação à API anterior](#11-diferenças-em-relação-à-api-anterior)
12. [O que ainda não foi portado](#12-o-que-ainda-não-foi-portado)

---

## 1. Arquitetura

O front-end fala **somente com o gateway**. O gateway valida o JWT e roteia para o serviço dono do recurso; cada
serviço **revalida o token** (o gateway não é a única barreira) e acessa apenas o seu próprio banco. Eventos de domínio
e auditoria trafegam pelo Kafka.

![Arquitetura geral](docs/diagramas/01-arquitetura.png)

Princípios:
- **Baixo acoplamento:** um único database PostgreSQL com **um schema por serviço** (sem JOIN entre schemas), sem JOIN entre serviços; integração por eventos Kafka.
- **Segurança em camadas:** JWT validado no gateway e em cada serviço; permissão e tenant checados no backend em toda operação.
- **Evolução versionada:** o schema só muda por migration Flyway (`hbm2ddl = none`).
- **Sem duplicação:** o que é comum (tenant, JWT, erros, auditoria, numeração, CRUD base) vive no módulo `shared`.

## 2. Serviços

| Módulo | Porta | Schema (database `iloca_bd`) | Responsabilidade |
|---|---|---|---|
| `shared` | — | — | biblioteca: tenant, JWT/permissões, erros, auditoria (Kafka), numeração por empresa, `CrudService` |
| `gateway` | 8080 | — | valida JWT, CORS, roteia `/api/{recurso}/**` (compatível com o front atual) e `/api/{serviço}/**` |
| `iam-service` | 8081 | `iloca_iam` | login/JWT, **empresas** (SUPER_ADMIN), usuários, perfis e permissões (ADMIN) |
| `cadastros-service` | 8082 | `iloca_cadastros` | clientes, parceiros, funcionários, equipamentos (+fotos), implementos, estoque (+movimentações), pneus (+histórico, romaneios, pendências), checklists, configurações |
| `comercial-service` | 8083 | `iloca_comercial` | propostas, frases, tabelas de preços, prazos, contratos (+equipamentos) |
| `operacao-service` | 8084 | `iloca_operacao` | medições (aprovar/retornar), mobilizações, manutenções/OS, revisões, vendas (+itens), NFs (+itens), seguros, tratativas |
| `financeiro-service` | 8085 | `iloca_financeiro` | despesas, contas a receber, contas bancárias (+movimentações), investimentos, ajudas de motorista, prejuízos, **contas a vencer** e relatórios financeiros |
| `alertas-service` | 8086 | `iloca_alertas` | **Gestão à vista**: pendências manuais + painel que agrega as fatias dos outros serviços |
| `documentos-service` | 8087 | `iloca_documentos` | esqueleto (metadados; S3/MinIO) |
| `auditoria-service` | 8088 | `iloca_auditoria` | consome `iloca.auditoria` e expõe `GET /auditoria` (filtros por usuário, módulo, ação, período e texto; paginado) |

Swagger de cada serviço: `http://localhost:<porta>/swagger-ui` (spec gerada em tempo de compilação, com esquema Bearer).

## 3. Multiempresa e ciclo de uma requisição

Empresa = **tenant**. O `empresa_id` vem **somente do JWT**: os DTOs de request não têm esse campo e qualquer valor
enviado é ignorado. O diagrama mostra o caminho de um `POST /api/clientes`:

![Ciclo de uma requisição](docs/diagramas/02-requisicao-multiempresa.png)

Garantias do isolamento:
- Toda tabela de negócio tem `empresa_id NOT NULL` e índice.
- `TenantRepository` só expõe consultas com o tenant (`findByIdAndEmpresaId`...). **ID de outra empresa devolve 404**
  em leitura, edição e exclusão. Não existe `findById(id)` sem tenant.
- Vínculos entre tabelas do mesmo serviço (ex.: item → pai) são validados contra o tenant.
  Referências entre serviços (ex.: `cliente_id` em um contrato) são apenas ids.
- Numeração automática (`MED-000001`, `DESP-000001`...) é por empresa.
- Eventos Kafka carregam `empresaId` e os consumidores gravam sempre no tenant do evento.
- `login` de usuário é único globalmente.

## 4. Usuários, perfis e permissões

![Hierarquia de usuários](docs/diagramas/03-hierarquia-usuarios.png)

| Perfil | Pode |
|---|---|
| **SUPER_ADMIN** | cadastrar/gerenciar empresas e criar o **primeiro ADMIN** de cada uma (`POST /empresas/{id}/admin`). Não acessa dados de negócio (403). Não tem empresa (garantido por `CHECK` no banco) |
| **ADMIN** | criar/gerenciar usuários e perfis **da própria empresa** e definir permissões. Não cria ADMIN/SUPER_ADMIN, não altera o próprio perfil e não se exclui |
| demais perfis | o que as permissões concedidas permitirem |

**Autenticação:** `POST /api/auth/login` (público) devolve um JWT HS256 com `sub` (id do usuário), `empresaId`, `perfil`,
`permissoes` e `exp` (a sessão vale **até 00:00**, no fuso `JWT_FUSO`; depois disso é preciso entrar de novo). Todas as outras rotas exigem `Authorization: Bearer <token>`.

**Permissões** por módulo: `modulo` (acessar), `modulo:editar` (criar/alterar) e `modulo:excluir`. O catálogo está em
`GET /perfis/catalogo`; chaves fora dele são recusadas, então ninguém ganha poder de ADMIN por permissão. A checagem é
feita no backend em toda operação.

**Proteções:** senhas com BCrypt (custo 12) e política mínima (8 caracteres, letras e números); bloqueio após 5 falhas
em 15 minutos por login (30 por IP), também nas confirmações de senha; mesma mensagem para login inexistente e senha errada; empresa inativa não loga; `ADMIN` define o perfil
mas nunca eleva a si mesmo; ações sensíveis (acerto de saldo) exigem a **senha do próprio usuário**, conferida no iam.

## 5. Comunicação entre serviços (Kafka e HTTP)

![Comunicação entre serviços](docs/diagramas/04-eventos-kafka.png)

| Tópico | Produtor | Consumidor | Uso |
|---|---|---|---|
| `iloca.auditoria` | todos os serviços | auditoria-service | trilha (CRIAR, EDITAR, EXCLUIR, PAGAR, APROVAR, ACERTO_SALDO...) |
| `iloca.medicao.aprovada` | operacao | financeiro | gera conta a receber (contratante) ou despesas (parceiro/corretor) |
| `iloca.medicao.retornada` | operacao | financeiro | remove os lançamentos da medição retornada |
| `iloca.empresas` | iam | — (disponível) | ciclo de vida das empresas |

- Os eventos de negócio só são publicados **depois do commit** local (por isso a aprovação é dividida em
  `MedicaoTransacoes` + `MedicaoAcoesService`); consumidores são **idempotentes** (Kafka entrega ao menos uma vez).
- Há duas chamadas HTTP síncronas, ambas de leitura/validação: **operacao → financeiro** (`GET /lancamentos-medicao/{id}/baixas`,
  antes de retornar uma medição) e **financeiro → iam** (`POST /auth/confirmar-senha`).
- A consistência entre serviços é **eventual**: aprovar uma medição gera a conta a receber em cerca de 1 segundo.

## 6. Fluxo financeiro

![Fluxo financeiro](docs/diagramas/05-fluxo-financeiro.png)

- Status, saldo e dados de baixa **só mudam pelas ações de negócio** (`/despesas/{id}/acao`, `/contas-receber/{id}/acao`,
  `/medicoes/{id}/acao`, `/prejuizos/{id}/negociar`). O CRUD genérico ignora esses campos
  (ex.: criar uma despesa com `status_disp: "pago"` não a marca como paga).
- Todo movimento de saldo trava a conta (`SELECT ... FOR UPDATE`) e grava uma movimentação com saldo anterior e novo.
- Estornos, remarcações, atrasos e renegociações exigem motivo (mínimo 5 caracteres) e vão para a auditoria.

## 7. Modelo de dados

![Modelo de dados](docs/diagramas/06-modelo-de-dados.png)

Cada serviço tem `src/main/resources/db/migration/V1__schema.sql`, gerado a partir do modelo legado. Foi usada **apenas a
estrutura** (tabelas, tipos e relacionamentos); nenhum dado foi copiado ou migrado.

## 8. Estrutura do código

```
common/<entidade>/   Entidade.java · EntidadeRequestDTO.java · EntidadeResponseDTO.java
repositories/        EntidadeRepository.java
services/            EntidadeService.java
controllers/         EntidadeController.java
kafka/               Topics.java · producer/ · consumer/ · event/
```

- O CRUD de cadastros, comercial, operação, financeiro e alertas é **gerado** por
  `node tools/gerar-servicos.mjs <caminho>/prisma/schema.prisma` (entidade, DTOs, repository, service, controller e a
  migration de cada serviço). Campos que não podem vir do cliente são declarados em `protegidos` / `protegidosEdicao`.
- Regras de negócio ficam em classes escritas à mão ao lado (`DespesaAcoesService`, `ContaReceberAcoesService`,
  `MedicaoTransacoes`, `LancamentoMedicaoService`...), que o gerador não sobrescreve.
- O produtor de auditoria fica no `shared` (usado por todos); os tópicos de domínio ficam no `kafka/` de cada serviço.

## 9. Como executar

Pré-requisitos: **Java 25** e **Docker**. Copie `.env.example` para `.env` e preencha os valores.

```bash
docker compose up -d kafka minio              # infraestrutura (o PostgreSQL é o remoto; local descartável: --profile localdb up -d postgres)
./mvnw -DskipTests package                   # compila todos os módulos
java -jar iam-service/target/iam-service-0.1.jar   # um serviço (com as variáveis abaixo exportadas)
docker compose --profile apps up -d --build  # infra + todos os serviços + gateway
```

**Banco:** um único PostgreSQL (`iloca_bd`, Locaweb) com os schemas `iloca_iam`, `iloca_cadastros`, `iloca_comercial`,
`iloca_operacao`, `iloca_financeiro`, `iloca_alertas`, `iloca_documentos` e `iloca_auditoria`. Cada serviço fixa o schema na conexão
(`currentSchema`), no Hibernate (`default_schema`) e no Flyway (`schemas`). O **Flyway vem desligado** (`FLYWAY_ENABLED=false`);
o DDL de produção é aplicado manualmente a partir de `docs/sql/`. Detalhes e scripts: `docs/sql/`.

### Variáveis de ambiente

| Variável | Onde | Obrigatória | Descrição |
|---|---|---|---|
| `JWT_SECRET` | todos + gateway | sim | segredo HS256 (32+ caracteres), **o mesmo em todos** |
| `DB_HOST` / `DB_PORT` / `DB_NAME` | serviços | host sim | `iloca_bd.postgresql.dbaas.com.br` / `5432` / `iloca_bd` |
| `DB_USER` / `DB_PASSWORD` | serviços | senha sim | usuário (padrão `iloca_bd`) e senha — **nunca versionar** |
| `DB_SCHEMA` | serviços | não | já tem o padrão de cada serviço (ex.: `iloca_iam`); o compose fixa por serviço |
| `FLYWAY_ENABLED` | serviços | não | padrão `false`; `true` só em PostgreSQL local descartável |
| `KAFKA_BOOTSTRAP_SERVERS` | serviços | não | padrão `localhost:9092` |
| `SUPER_ADMIN_LOGIN` / `SUPER_ADMIN_PASSWORD` | iam | 1ª subida | cria o SUPER_ADMIN uma única vez (login padrão `ronaldo`). **Troque a senha inicial** |
| `IAM_URL` | financeiro, operacao | não | padrão `http://localhost:8081` |
| `CADASTROS_URL` | operacao | não | padrão `http://localhost:8082` |
| `FINANCEIRO_URL` | operacao | não | padrão `http://localhost:8085` |
| `*_URL` dos serviços | gateway | não | destinos do roteamento |
| `FRONT_ORIGIN` | gateway | não | origem CORS (`http://localhost:3000`) |
| `JWT_FUSO` | iam | não | fuso da meia-noite que encerra a sessão (padrão `America/Sao_Paulo`) |
| `POSTGRES_PORT` | compose (`localdb`) | não | porta do Postgres local descartável (usa `DB_PASSWORD`) |

Nenhum segredo fica no código; o `.env` não é versionado.

### Regenerar os diagramas

```bash
node tools/diagramas.mjs && node tools/diagramas-png.mjs   # SVG -> PNG (usa Edge/Chrome headless)
```

## 10. Testes ponta a ponta

Com iam, cadastros, operacao, financeiro, auditoria e gateway no ar:

```bash
SUPER_ADMIN_PASSWORD=... node tools/e2e.mjs            # 43 checks: autenticação, hierarquia, isolamento entre empresas, permissões, auditoria
SUPER_ADMIN_PASSWORD=... node tools/e2e-negocio.mjs    # 53 checks: baixas, saldo concorrente, medição -> Kafka -> contas, prejuízo (via gateway)
SUPER_ADMIN_PASSWORD=... node tools/e2e-painel.mjs      # 64 checks: auditoria com filtros, contas a vencer, relatórios, Gestão à vista, ações do financeiro
```

## 11. Diferenças em relação à API anterior

- Autenticação por `Authorization: Bearer`; o login devolve o token no mesmo formato. Não há cookie `mh3_token`.
- `empresas` agora são as **empresas clientes (tenants)**, geridas só pelo SUPER_ADMIN. O conceito antigo de empresa
  emitente (principal/secundária) virou o campo `empresa_emitente_id` (antes `empresa_id` em contratos, medições,
  equipamentos e investimentos).
- Ids chegam como número (antes string) e valores decimais como número JSON (antes string). Ids de tabelas com id
  texto são gerados pelo servidor.
- Exclusão pelo gateway exige, além da permissão `modulo:excluir`, a senha do próprio usuário no cabeçalho
  `X-Confirmacao-Senha` (percent-encoding). A senha não vai mais no corpo.
- Aprovar/retornar medição gera/remove os lançamentos de forma assíncrona (Kafka).

## 12. Relatórios, Gestão à vista e o que ainda não foi portado

**Relatórios** (`/relatorios-financeiro`, `/relatorios-operacao`, `/relatorios-cadastros`, cada um no serviço que guarda os dados;
exigem o módulo `relatorios`): a pagar, a receber, pagar e receber, lucro (caixa), clientes e parceiros (financeiro);
faturamento e lucro sobre parceiros (operação); estoque, pneus em estoque e movimentação de pneus (cadastros).
Como a empresa agora é o tenant, o "lucro por empresa" é uma única linha (recebido − pago) e não há mais quebra por empresa emitente.

**Gestão à vista** (`GET /pendencias` no alertas-service): pendências manuais, documentos da frota (10 dias), seguros (15 dias),
contratos a vencer (15 dias), medições a gerar (permissão em medições), revisões vencidas, pneus pendentes e romaneios em aberto. Cada bloco vem do serviço dono do dado,
com o token do usuário; se um serviço estiver fora do ar só o bloco dele fica vazio.

**Contas a vencer** (`GET /contas-vencidas`): contas a pagar e a receber vencidas ou que vencem em até 10 dias.

**Ainda não portado** (hoje só há o CRUD ou o bloco vem vazio): movimentação de estoque (entrada/saída/ajuste), ações de pneus
(inutilizar, voltar ao estoque, retorno de romaneio, entrada de pendência de OS), OS/manutenção (finalizar/reabrir gerando despesas),
vendas (faturar → conta a receber), saldo de horas consumidas do contrato, parcelas de financiamento
(frota/implementos), ajudas de motorista recorrentes (bloco do painel), validação de placas do seguro,
relatório *resultado por placa* (depende de dados de vários serviços; o de *pendências* é montado no front a partir de `/pendencias`), fluxo de caixa, link de PDF compartilhado,
fotos de equipamento por rota aninhada, filtros `?search=`/`?mes=` das listas e o `documentos-service`.
