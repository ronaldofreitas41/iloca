-- Rodar em producao ANTES de publicar o servico financeiro.
SET search_path TO iloca_financeiro;

-- Ajuda de custo: motorista ou corretor. Corretor tem permissão própria ("corretores") e os valores,
-- telefone e dados de pagamento dele só aparecem para quem tem "corretores:valores".
-- Os registros que já existem ficam como motorista; o ADMIN muda para corretor na edição.
-- Produção: aplicar manualmente no schema do financeiro-service (FLYWAY_ENABLED=false).
ALTER TABLE ajudas_motorista ADD COLUMN IF NOT EXISTS tipo VARCHAR(20) NOT NULL DEFAULT 'motorista';
ALTER TABLE ajudas_motorista DROP CONSTRAINT IF EXISTS ck_ajudas_motorista_tipo;
ALTER TABLE ajudas_motorista ADD CONSTRAINT ck_ajudas_motorista_tipo CHECK (tipo IN ('motorista', 'corretor'));
