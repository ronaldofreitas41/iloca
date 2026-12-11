-- Rodar em producao ANTES de publicar o servico comercial.
SET search_path TO iloca_comercial;

-- Proposta: placa do equipamento oferecido (opcional). Com um equipamento só, vai para o contrato ao aprovar.
-- Produção: aplicar manualmente no schema do comercial-service (FLYWAY_ENABLED=false).
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS placa VARCHAR(12);
