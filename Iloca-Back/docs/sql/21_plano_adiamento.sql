-- Adiamento do aviso do plano de manutencao. Rodar em producao ANTES de publicar o servico operacao.
SET search_path TO iloca_operacao;

ALTER TABLE plano_itens ADD COLUMN IF NOT EXISTS adiado_ate DATE;
ALTER TABLE plano_itens ADD COLUMN IF NOT EXISTS adiado_por VARCHAR(150);
ALTER TABLE plano_itens ADD COLUMN IF NOT EXISTS adiado_em TIMESTAMP;
