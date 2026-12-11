-- Proposta: valor da desmobilizacao separado do valor da mobilizacao. Rodar em producao ANTES de publicar o servico comercial.
SET search_path TO iloca_comercial;

ALTER TABLE propostas ADD COLUMN IF NOT EXISTS desmobil_valor NUMERIC(15,2);
