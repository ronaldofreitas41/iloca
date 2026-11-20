-- OPCIONAL: isolamento por role (cada serviço só acessa o seu schema). Exige que o painel Locaweb permita CREATE ROLE
-- (em DBaaS gerenciado normalmente NÃO permite; nesse caso, mantenha o usuário único iloca_bd e o isolamento é só por schema).
-- Substitua <SENHA_*> por senhas fortes ao executar; NÃO versionar as senhas.

CREATE ROLE iloca_iam_app LOGIN PASSWORD '<SENHA_IAM>';
GRANT USAGE ON SCHEMA iloca_iam TO iloca_iam_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_iam TO iloca_iam_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_iam TO iloca_iam_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_iam GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_iam_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_iam GRANT USAGE, SELECT ON SEQUENCES TO iloca_iam_app;
ALTER ROLE iloca_iam_app SET search_path = iloca_iam;

CREATE ROLE iloca_cadastros_app LOGIN PASSWORD '<SENHA_CADASTROS>';
GRANT USAGE ON SCHEMA iloca_cadastros TO iloca_cadastros_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_cadastros TO iloca_cadastros_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_cadastros TO iloca_cadastros_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_cadastros GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_cadastros_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_cadastros GRANT USAGE, SELECT ON SEQUENCES TO iloca_cadastros_app;
ALTER ROLE iloca_cadastros_app SET search_path = iloca_cadastros;

CREATE ROLE iloca_comercial_app LOGIN PASSWORD '<SENHA_COMERCIAL>';
GRANT USAGE ON SCHEMA iloca_comercial TO iloca_comercial_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_comercial TO iloca_comercial_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_comercial TO iloca_comercial_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_comercial GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_comercial_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_comercial GRANT USAGE, SELECT ON SEQUENCES TO iloca_comercial_app;
ALTER ROLE iloca_comercial_app SET search_path = iloca_comercial;

CREATE ROLE iloca_operacao_app LOGIN PASSWORD '<SENHA_OPERACAO>';
GRANT USAGE ON SCHEMA iloca_operacao TO iloca_operacao_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_operacao TO iloca_operacao_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_operacao TO iloca_operacao_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_operacao GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_operacao_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_operacao GRANT USAGE, SELECT ON SEQUENCES TO iloca_operacao_app;
ALTER ROLE iloca_operacao_app SET search_path = iloca_operacao;

CREATE ROLE iloca_financeiro_app LOGIN PASSWORD '<SENHA_FINANCEIRO>';
GRANT USAGE ON SCHEMA iloca_financeiro TO iloca_financeiro_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_financeiro TO iloca_financeiro_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_financeiro TO iloca_financeiro_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_financeiro GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_financeiro_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_financeiro GRANT USAGE, SELECT ON SEQUENCES TO iloca_financeiro_app;
ALTER ROLE iloca_financeiro_app SET search_path = iloca_financeiro;

CREATE ROLE iloca_alertas_app LOGIN PASSWORD '<SENHA_ALERTAS>';
GRANT USAGE ON SCHEMA iloca_alertas TO iloca_alertas_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_alertas TO iloca_alertas_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_alertas TO iloca_alertas_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_alertas GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_alertas_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_alertas GRANT USAGE, SELECT ON SEQUENCES TO iloca_alertas_app;
ALTER ROLE iloca_alertas_app SET search_path = iloca_alertas;

CREATE ROLE iloca_documentos_app LOGIN PASSWORD '<SENHA_DOCUMENTOS>';
GRANT USAGE ON SCHEMA iloca_documentos TO iloca_documentos_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_documentos TO iloca_documentos_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_documentos TO iloca_documentos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_documentos GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_documentos_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_documentos GRANT USAGE, SELECT ON SEQUENCES TO iloca_documentos_app;
ALTER ROLE iloca_documentos_app SET search_path = iloca_documentos;

CREATE ROLE iloca_auditoria_app LOGIN PASSWORD '<SENHA_AUDITORIA>';
GRANT USAGE ON SCHEMA iloca_auditoria TO iloca_auditoria_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA iloca_auditoria TO iloca_auditoria_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA iloca_auditoria TO iloca_auditoria_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_auditoria GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iloca_auditoria_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA iloca_auditoria GRANT USAGE, SELECT ON SEQUENCES TO iloca_auditoria_app;
ALTER ROLE iloca_auditoria_app SET search_path = iloca_auditoria;

-- Impede acesso por PUBLIC a schemas de outros serviços (o default já não concede USAGE em schemas novos).
-- Migrations (DDL) devem rodar com o dono (iloca_bd), nunca com as roles *_app.
-- Para usar: no docker-compose/.env, passe DB_USER/DB_PASSWORD específicos por serviço.
