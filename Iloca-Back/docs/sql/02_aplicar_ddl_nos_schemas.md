# Aplicar o DDL (V1) em cada schema — manual

Use SOMENTE se os schemas estiverem vazios (as tabelas ainda não existem neles). O Flyway da aplicação fica
desligado em produção (`FLYWAY_ENABLED=false`). Nada aqui é executado automaticamente.

```bash
# exemplo para um serviço; repita para cada um. A senha vem do ambiente (PGPASSWORD), nunca em arquivo versionado.
PGOPTIONS="-c search_path=iloca_iam" psql -h iloca_bd.postgresql.dbaas.com.br -U iloca_bd -d iloca_bd \
  -v ON_ERROR_STOP=1 --single-transaction -f iam-service/src/main/resources/db/migration/V1__schema.sql
```

Serviços com migration: iam, cadastros, comercial, operacao, financeiro, alertas, auditoria.
`documentos-service` ainda não tem migration (nenhuma tabela).

Para ligar o Flyway no futuro sem ele tentar recriar o V1, registre a baseline manualmente (uma vez por schema):

```bash
flyway baseline -url=jdbc:postgresql://HOST:5432/iloca_bd -user=iloca_bd \
  -schemas=iloca_iam -defaultSchema=iloca_iam -baselineVersion=1
```

Se as tabelas já existem em `public` com dados, NÃO aplique o V1: use `04_mover_tabelas_de_public_TEMPLATE.sql`
depois de revisar o resultado de `00_diagnostico_readonly.sql`.
