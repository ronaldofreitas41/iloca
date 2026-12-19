-- Rodar em producao ANTES de publicar o servico financeiro.
SET search_path TO iloca_financeiro;

-- Rateio de uma despesa entre várias placas: [{"placa":"ABC1D23","valor":2000.00}]. Pode rodar mais de uma vez.
ALTER TABLE despesas ADD COLUMN IF NOT EXISTS rateio TEXT;
