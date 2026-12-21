-- "rel:historico-manutencao" (Histórico de manutenção) liberado para os usuários e perfis que acessam Relatórios.
-- Depois o ADMIN ajusta em Permissões. Vale no próximo login. Pode rodar mais de uma vez.
-- Produção: aplicar manualmente no schema do iam-service (FLYWAY_ENABLED=false): docs/sql/29_permissao_historico_manutencao.sql.

CREATE OR REPLACE FUNCTION pg_temp.conceder(atual TEXT, se_tem TEXT, novas TEXT[]) RETURNS TEXT AS $$
    SELECT CASE
        WHEN atual IS NULL OR left(btrim(atual), 1) <> '[' OR NOT (atual::jsonb ? se_tem) THEN atual
        ELSE (SELECT jsonb_agg(DISTINCT x ORDER BY x)::text
              FROM (SELECT jsonb_array_elements_text(atual::jsonb) AS x UNION SELECT unnest(novas)) t)
    END
$$ LANGUAGE sql IMMUTABLE;

UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'relatorios', ARRAY['rel:historico-manutencao']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'relatorios', ARRAY['rel:historico-manutencao']);
