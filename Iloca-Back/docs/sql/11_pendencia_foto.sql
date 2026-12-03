-- Pendencia manual com foto. Rodar em producao ANTES de publicar o servico alertas.
SET search_path TO iloca_alertas;

ALTER TABLE pendencias_manuais ADD COLUMN IF NOT EXISTS foto TEXT;
