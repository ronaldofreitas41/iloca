-- Vencimento da empresa: pagamento da mensalidade ou fim do teste grátis (definido pelo SUPER_ADMIN).
-- NULL = sem vencimento. Produção: aplicar manualmente no schema do iam-service (FLYWAY_ENABLED=false).
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS data_vencimento DATE;
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS tipo_vencimento VARCHAR(20);
ALTER TABLE empresas DROP CONSTRAINT IF EXISTS ck_empresas_tipo_vencimento;
ALTER TABLE empresas ADD CONSTRAINT ck_empresas_tipo_vencimento
    CHECK (tipo_vencimento IS NULL OR tipo_vencimento IN ('pagamento', 'teste_gratis'));
