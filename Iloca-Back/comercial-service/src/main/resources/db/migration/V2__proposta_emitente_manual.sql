-- Proposta manual: CNPJ e cidade da empresa emitente.
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS emitente_cnpj VARCHAR(20);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS emitente_cidade VARCHAR(120);
