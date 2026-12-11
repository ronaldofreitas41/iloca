-- Proposta: valor da desmobilização separado do valor da mobilização.
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS desmobil_valor NUMERIC(15,2);
