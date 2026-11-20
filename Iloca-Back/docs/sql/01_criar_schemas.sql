-- Cria os 8 schemas (idempotente, NÃO destrutivo: sem DROP, sem TRUNCATE). Revisar e executar manualmente.
-- Requer privilégio CREATE no database iloca_bd para o usuário que executa.
CREATE SCHEMA IF NOT EXISTS iloca_iam;
CREATE SCHEMA IF NOT EXISTS iloca_cadastros;
CREATE SCHEMA IF NOT EXISTS iloca_comercial;
CREATE SCHEMA IF NOT EXISTS iloca_operacao;
CREATE SCHEMA IF NOT EXISTS iloca_financeiro;
CREATE SCHEMA IF NOT EXISTS iloca_alertas;
CREATE SCHEMA IF NOT EXISTS iloca_documentos;
CREATE SCHEMA IF NOT EXISTS iloca_auditoria;
