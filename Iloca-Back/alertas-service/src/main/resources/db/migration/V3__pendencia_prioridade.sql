-- Prioridade da pendencia manual.
ALTER TABLE pendencias_manuais ADD COLUMN IF NOT EXISTS prioridade VARCHAR(5);
