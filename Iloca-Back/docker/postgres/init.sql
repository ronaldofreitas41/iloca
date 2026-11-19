-- Um banco por serviço (database-per-service) na mesma instância PostgreSQL local.
-- Executado apenas na primeira inicialização do volume.
CREATE DATABASE iloca_iam OWNER iloca;
CREATE DATABASE iloca_cadastros OWNER iloca;
CREATE DATABASE iloca_comercial OWNER iloca;
CREATE DATABASE iloca_operacao OWNER iloca;
CREATE DATABASE iloca_financeiro OWNER iloca;
CREATE DATABASE iloca_alertas OWNER iloca;
CREATE DATABASE iloca_documentos OWNER iloca;
CREATE DATABASE iloca_auditoria OWNER iloca;
