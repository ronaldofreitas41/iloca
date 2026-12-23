-- Produção: rodar ANTES do deploy do iam-service. Pode rodar mais de uma vez.
-- Plano da empresa (definido pelo SUPER_ADMIN): decide quais funções do sistema ela acessa.
-- plano NULL = sem plano definido, acesso a tudo: empresas existentes não perdem nada até receberem um plano.
ALTER TABLE iloca_iam.empresas ADD COLUMN IF NOT EXISTS plano VARCHAR(30);
ALTER TABLE iloca_iam.empresas ADD COLUMN IF NOT EXISTS plano_funcoes TEXT;

UPDATE iloca_iam.empresas SET plano = 'teste_gratis' WHERE plano IS NULL AND grupo_id IS NULL AND tipo_vencimento = 'teste_gratis';
