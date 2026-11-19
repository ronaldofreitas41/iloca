# Iloca — Backend

Monorepo Maven multi-módulo (Micronaut 5, Java 25). Front (Next.js) fala só com o **gateway**.

```
Front ──► gateway (JWT/Keycloak, CORS, roteamento /api/{servico}/**) ──► serviços
                                                                          │
                                                        Kafka ◄── eventos de domínio
                                         cada serviço tem seu próprio banco MySQL
```

| Módulo | Porta | Banco | Responsabilidade |
|---|---|---|---|
| gateway | 8080 | — | valida JWT, CORS, roteia |
| iam-service | 8081 | iloca_iam | usuários, perfis, permissões por módulo, empresas do grupo |
| cadastros-service | 8082 | iloca_cadastros | clientes, parceiros, frota, implementos, funcionários, pneus, estoque |
| comercial-service | 8083 | iloca_comercial | propostas, frases salvas, contratos, equipamentos do contrato |
| operacao-service | 8084 | iloca_operacao | medições, mobilizações, manutenção/OS, revisões, vendas |
| financeiro-service | 8085 | iloca_financeiro | contas a receber/pagar, fluxo de caixa, financiamentos, ajudas de motorista |
| alertas-service | 8086 | iloca_alertas | gestão à vista: pendências, prazos, remarcações, vencimentos |
| documentos-service | 8087 | iloca_documentos | metadados; arquivos em S3/MinIO |
| auditoria-service | 8088 | iloca_auditoria | trilha de auditoria (consome eventos) |

Infra (docker-compose): MySQL 8.4 (um banco por serviço, criados em `docker/mysql/init.sql`), Kafka (KRaft), Keycloak (:8180), MinIO (:9000/:9001).

## Rodando

```bash
docker compose up -d                         # só infra
./mvnw -pl cadastros-service mn:run          # um serviço pela linha de comando
docker compose --profile apps up -d --build  # infra + todos os serviços + gateway
```

Crie o realm `iloca` no Keycloak (http://localhost:8180, admin/admin) para o gateway validar os tokens.

## Pendências
- Migrations (Flyway/Liquibase): hoje `hbm2ddl=update`.
- Segurança nos serviços (hoje só o gateway valida o JWT; os serviços confiam na rede interna).
- Tópicos/eventos de domínio e o consumidor do `auditoria-service`.
