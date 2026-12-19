-- Rodar em producao ANTES de publicar o servico financeiro.
SET search_path TO iloca_financeiro;

-- Ajuda de custo (motorista e corretor) ativa ou inativa. Os registros que já existem ficam ativos.
-- Inativa não gera pendência mensal. Pode rodar mais de uma vez.
ALTER TABLE ajudas_motorista ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;
