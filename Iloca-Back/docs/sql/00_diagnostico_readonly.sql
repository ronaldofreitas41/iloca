-- SOMENTE LEITURA. Execute primeiro, no painel/cliente SQL da Locaweb, e compartilhe o resultado.
-- Objetivo: descobrir ONDE estão hoje as tabelas com dados (schema public? outro?) antes de qualquer mudança.

-- 1) Schemas existentes
SELECT schema_name FROM information_schema.schemata ORDER BY 1;

-- 2) Tabelas por schema (exclui catálogos do sistema)
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_type = 'BASE TABLE' AND table_schema NOT IN ('pg_catalog','information_schema')
ORDER BY 1, 2;

-- 3) Estimativa de linhas por tabela (sem varrer a tabela)
SELECT schemaname, relname, n_live_tup AS linhas_estimadas
FROM pg_stat_user_tables ORDER BY 1, 2;

-- 4) Histórico do Flyway, se existir (em qualquer schema)
SELECT table_schema FROM information_schema.tables WHERE table_name = 'flyway_schema_history';

-- 5) Permissões do usuário atual
SELECT current_user, has_database_privilege(current_user, current_database(), 'CREATE') AS pode_criar_schema;
SELECT version();
