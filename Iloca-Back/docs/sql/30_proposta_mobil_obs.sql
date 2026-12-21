-- Proposta: observação na área de Mobilização / Desmobilização. Rodar em producao ANTES de publicar o servico comercial.
SET search_path TO iloca_comercial;

ALTER TABLE propostas ADD COLUMN IF NOT EXISTS mobil_obs TEXT;
