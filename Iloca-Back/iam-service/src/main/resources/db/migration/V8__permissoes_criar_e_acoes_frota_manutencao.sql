-- Permissões mais finas, sem ninguém perder acesso na troca (o ADMIN ajusta depois em Usuários):
--   "modulo:criar" (novo)        <- quem já tinha "modulo:editar" (antes editar cobria criar e alterar)
--   frota:vencimentos, frota:foto_incluir/alterar/excluir  <- quem tinha "frota:editar"
--   manutencao:os_preventiva/os_corretiva/os_pneus (tipos de OS)  <- quem tinha "manutencao:editar"
-- Excluir continua separado ("modulo:excluir"). Vale no próximo login. Pode rodar mais de uma vez.
-- Produção: aplicar manualmente no schema do iam-service (FLYWAY_ENABLED=false).

CREATE OR REPLACE FUNCTION pg_temp.conceder_criar(atual TEXT) RETURNS TEXT AS $$
    SELECT CASE
        WHEN atual IS NULL OR left(btrim(atual), 1) <> '[' THEN atual
        ELSE (SELECT jsonb_agg(DISTINCT x ORDER BY x)::text FROM (
                SELECT jsonb_array_elements_text(atual::jsonb) AS x
                UNION
                SELECT regexp_replace(e, ':editar$', ':criar')
                FROM jsonb_array_elements_text(atual::jsonb) e WHERE e LIKE '%:editar') t)
    END
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION pg_temp.conceder(atual TEXT, se_tem TEXT, novas TEXT[]) RETURNS TEXT AS $$
    SELECT CASE
        WHEN atual IS NULL OR left(btrim(atual), 1) <> '[' OR NOT (atual::jsonb ? se_tem) THEN atual
        ELSE (SELECT jsonb_agg(DISTINCT x ORDER BY x)::text
              FROM (SELECT jsonb_array_elements_text(atual::jsonb) AS x UNION SELECT unnest(novas)) t)
    END
$$ LANGUAGE sql IMMUTABLE;

UPDATE usuarios SET permissoes = pg_temp.conceder_criar(permissoes);
UPDATE perfis SET permissoes = pg_temp.conceder_criar(permissoes);

UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'frota:editar',
    ARRAY['frota:vencimentos', 'frota:foto_incluir', 'frota:foto_alterar', 'frota:foto_excluir']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'frota:editar',
    ARRAY['frota:vencimentos', 'frota:foto_incluir', 'frota:foto_alterar', 'frota:foto_excluir']);

UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'manutencao:editar',
    ARRAY['manutencao:os_preventiva', 'manutencao:os_corretiva', 'manutencao:os_pneus']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'manutencao:editar',
    ARRAY['manutencao:os_preventiva', 'manutencao:os_corretiva', 'manutencao:os_pneus']);
