-- Frota: entrada do financiamento. Rodar em produção ANTES de publicar o serviço cadastros.
SET search_path TO iloca_cadastros;

ALTER TABLE equipamentos ADD COLUMN IF NOT EXISTS valor_entrada NUMERIC(14,2);
ALTER TABLE implementos ADD COLUMN IF NOT EXISTS valor_entrada NUMERIC(14,2);
