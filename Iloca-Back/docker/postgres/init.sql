-- SOMENTE para o PostgreSQL local descartável (perfil "localdb" do docker-compose).
-- Executa apenas na primeira inicialização do volume, dentro do database iloca_bd.
-- Um database, um schema por serviço. Em produção (Locaweb) use docs/sql/01_criar_schemas.sql (revisão manual).
CREATE SCHEMA IF NOT EXISTS iloca_iam;
CREATE SCHEMA IF NOT EXISTS iloca_cadastros;
CREATE SCHEMA IF NOT EXISTS iloca_comercial;
CREATE SCHEMA IF NOT EXISTS iloca_operacao;
CREATE SCHEMA IF NOT EXISTS iloca_financeiro;
CREATE SCHEMA IF NOT EXISTS iloca_alertas;
CREATE SCHEMA IF NOT EXISTS iloca_documentos;
CREATE SCHEMA IF NOT EXISTS iloca_auditoria;
