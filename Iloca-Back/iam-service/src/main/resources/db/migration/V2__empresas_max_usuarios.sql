-- Limite de usuários por empresa (definido pelo SUPER_ADMIN na criação da empresa).
-- NULL = sem limite (empresas criadas antes deste campo). O limite inclui o ADMIN da empresa.
-- Produção: aplicar manualmente no schema do iam-service (FLYWAY_ENABLED=false).
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS max_usuarios INTEGER;
ALTER TABLE empresas DROP CONSTRAINT IF EXISTS ck_empresas_max_usuarios;
ALTER TABLE empresas ADD CONSTRAINT ck_empresas_max_usuarios CHECK (max_usuarios IS NULL OR max_usuarios >= 1);
