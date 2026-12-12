-- Empresas secundárias (aba Empresas): grupo_id aponta para o cliente do sistema dono delas; NULL = cliente (tenant).
-- O CNPJ só é único entre clientes; uma empresa secundária pode repetir o CNPJ de outra.
-- Produção: aplicar manualmente no schema do iam-service (FLYWAY_ENABLED=false). Pode rodar mais de uma vez.
ALTER TABLE empresas ADD COLUMN IF NOT EXISTS grupo_id BIGINT REFERENCES empresas (id);
CREATE INDEX IF NOT EXISTS idx_empresas_grupo ON empresas (grupo_id);

DROP INDEX IF EXISTS uk_empresas_cnpj;
CREATE UNIQUE INDEX uk_empresas_cnpj ON empresas (cnpj) WHERE cnpj IS NOT NULL AND grupo_id IS NULL;
