-- Proposta manual: CNPJ e cidade. Rodar em producao ANTES de publicar o servico comercial.
SET search_path TO iloca_comercial;

ALTER TABLE propostas ADD COLUMN IF NOT EXISTS emitente_cnpj VARCHAR(20);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS emitente_cidade VARCHAR(120);
