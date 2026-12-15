-- Adiamento do aviso de item do plano de manutencao (ate 30 dias, renovavel; nao vale para revisao preventiva).
ALTER TABLE plano_itens ADD COLUMN IF NOT EXISTS adiado_ate DATE;
ALTER TABLE plano_itens ADD COLUMN IF NOT EXISTS adiado_por VARCHAR(150);
ALTER TABLE plano_itens ADD COLUMN IF NOT EXISTS adiado_em TIMESTAMP;
