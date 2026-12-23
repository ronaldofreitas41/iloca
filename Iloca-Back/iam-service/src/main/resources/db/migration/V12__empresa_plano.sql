-- Plano da empresa (definido pelo SUPER_ADMIN): decide quais funções do sistema ela acessa.
-- plano NULL = sem plano definido, acesso a tudo: empresas existentes não perdem nada até receberem um plano.
-- plano_funcoes: JSON com as funções liberadas quando o SUPER_ADMIN ajusta o padrão do plano; NULL = segue o plano.
-- Produção: aplicar manualmente no schema do iam-service (FLYWAY_ENABLED=false): docs/sql/34_empresa_plano.sql.
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS plano VARCHAR(30);
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS plano_funcoes TEXT;

-- quem já estava em teste grátis continua com acesso a tudo, agora com o plano identificado
UPDATE empresas SET plano = 'teste_gratis' WHERE plano IS NULL AND grupo_id IS NULL AND tipo_vencimento = 'teste_gratis';
