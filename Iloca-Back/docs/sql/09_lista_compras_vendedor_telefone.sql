-- Lista de compras: vendedor e telefone. Rodar em produção ANTES de publicar o serviço cadastros.
SET search_path TO iloca_cadastros;

ALTER TABLE lista_compras ADD COLUMN IF NOT EXISTS vendedor VARCHAR(150);
ALTER TABLE lista_compras ADD COLUMN IF NOT EXISTS telefone VARCHAR(30);
