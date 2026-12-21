-- meses_tratados cresce 8 caracteres por mês tratado ("2026-01,2026-02,..."): VARCHAR(45) estourava em ~6 meses.
-- Em produção a coluna já é TEXT (alterada manualmente); aqui só alinha. Pode rodar mais de uma vez.
ALTER TABLE ajudas_motorista ALTER COLUMN meses_tratados TYPE TEXT;
