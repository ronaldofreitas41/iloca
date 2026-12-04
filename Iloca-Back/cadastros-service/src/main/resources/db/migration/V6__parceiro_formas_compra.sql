-- Fornecedor: formas de compra e se a empresa tem cadastro nele.
ALTER TABLE parceiros ADD COLUMN IF NOT EXISTS formas_compra VARCHAR(100);
ALTER TABLE parceiros ADD COLUMN IF NOT EXISTS empresa_cadastrada BOOLEAN;
