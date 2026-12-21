-- Produção: rodar antes do deploy do iam-service.
-- Cor do texto do rodapé dos PDFs (Configurações): contraste com a cor secundária, que pinta o fundo do rodapé.
-- Vazia, o PDF usa branco (como antes).
ALTER TABLE iloca_iam.empresas ADD COLUMN IF NOT EXISTS cor_texto_rodape VARCHAR(9);
