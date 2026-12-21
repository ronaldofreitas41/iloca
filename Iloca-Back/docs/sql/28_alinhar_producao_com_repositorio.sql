-- Alinha produção com as migrations (comparação de estrutura feita em 2026-12-20). Pode rodar mais de uma vez.

-- 1) financeiro: ajudas_motorista.ativo ficou sem NOT NULL/DEFAULT em produção (o V3/26_ajuda_ativo pede NOT NULL DEFAULT TRUE).
--    As ajudas com ativo NULL já eram tratadas como ativas pelo código; aqui só grava isso.
SET search_path TO iloca_financeiro;
UPDATE ajudas_motorista SET ativo = TRUE WHERE ativo IS NULL;
ALTER TABLE ajudas_motorista ALTER COLUMN ativo SET DEFAULT TRUE;
ALTER TABLE ajudas_motorista ALTER COLUMN ativo SET NOT NULL;

-- 2) financeiro V5: meses_tratados TEXT (em produção já está; não muda nada).
ALTER TABLE ajudas_motorista ALTER COLUMN meses_tratados TYPE TEXT;

-- 3) iam V9: grupo_id com ON DELETE CASCADE (em produção já está; recria igual).
SET search_path TO iloca_iam;
ALTER TABLE empresas DROP CONSTRAINT IF EXISTS empresas_grupo_id_fkey;
ALTER TABLE empresas ADD CONSTRAINT empresas_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES empresas (id) ON DELETE CASCADE;
