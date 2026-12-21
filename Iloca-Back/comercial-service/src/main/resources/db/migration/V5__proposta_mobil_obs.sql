-- Proposta: observação na área de Mobilização / Desmobilização. Pode rodar mais de uma vez.
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS mobil_obs TEXT;
