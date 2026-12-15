-- Rodar em producao ANTES de publicar os servicos (iam e cadastros).
SET search_path TO iloca_iam;

-- "pneus:romaneio" passa a cobrir só ver romaneios e dar saída para reforma. Lançar o retorno da reforma
-- ganha a chave "pneus:romaneio_retorno". Quem já tinha "pneus:romaneio" recebe a nova, para ninguém perder
-- acesso na troca; depois o ADMIN ajusta em Permissões. Vale no próximo login. Pode rodar mais de uma vez.

CREATE OR REPLACE FUNCTION pg_temp.conceder(atual TEXT, se_tem TEXT, novas TEXT[]) RETURNS TEXT AS $$
    SELECT CASE
        WHEN atual IS NULL OR left(btrim(atual), 1) <> '[' OR NOT (atual::jsonb ? se_tem) THEN atual
        ELSE (SELECT jsonb_agg(DISTINCT x ORDER BY x)::text
              FROM (SELECT jsonb_array_elements_text(atual::jsonb) AS x UNION SELECT unnest(novas)) t)
    END
$$ LANGUAGE sql IMMUTABLE;

UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'pneus:romaneio', ARRAY['pneus:romaneio_retorno']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'pneus:romaneio', ARRAY['pneus:romaneio_retorno']);
