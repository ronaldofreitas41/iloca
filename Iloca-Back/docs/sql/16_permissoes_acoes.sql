-- Rodar em producao ANTES de publicar os servicos (iam e os demais).
SET search_path TO iloca_iam;

-- Ações específicas de permissão (pneus, corretores, relatórios) e o módulo "corretores", separado de
-- "ajudas_motoristas". Para ninguém perder acesso na troca, cada usuário/perfil recebe as chaves novas
-- equivalentes ao que já podia fazer:
--   pneus:editar          -> pneus:cadastrar, pneus:romaneio, pneus:inutilizar, pneus:retorno_estoque
--   ajudas_motoristas(*)  -> corretores(*) e corretores:valores (ver R$, telefone e dados de pagamento)
--   propostas:editar      -> propostas:dizeres (salvar/excluir frases para reaproveitar)
--   relatorios            -> rel:<tipo> de todos os relatórios
-- Depois disso o ADMIN ajusta em Permissões. Vale no próximo login do usuário.
-- Produção: aplicar manualmente no schema do iam-service (FLYWAY_ENABLED=false). Pode rodar mais de uma vez.

CREATE OR REPLACE FUNCTION pg_temp.conceder(atual TEXT, se_tem TEXT, novas TEXT[]) RETURNS TEXT AS $$
    SELECT CASE
        WHEN atual IS NULL OR left(btrim(atual), 1) <> '[' OR NOT (atual::jsonb ? se_tem) THEN atual
        ELSE (SELECT jsonb_agg(DISTINCT x ORDER BY x)::text
              FROM (SELECT jsonb_array_elements_text(atual::jsonb) AS x UNION SELECT unnest(novas)) t)
    END
$$ LANGUAGE sql IMMUTABLE;

UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'pneus:editar',
    ARRAY['pneus:cadastrar', 'pneus:romaneio', 'pneus:inutilizar', 'pneus:retorno_estoque']);
UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'ajudas_motoristas', ARRAY['corretores', 'corretores:valores']);
UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'propostas:editar', ARRAY['propostas:dizeres']);
UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'ajudas_motoristas:editar', ARRAY['corretores:editar']);
UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'ajudas_motoristas:excluir', ARRAY['corretores:excluir']);
UPDATE usuarios SET permissoes = pg_temp.conceder(permissoes, 'relatorios', ARRAY[
    'rel:faturamento', 'rel:lucro-empresa', 'rel:lucro-parceiros', 'rel:a-pagar', 'rel:a-receber', 'rel:pagar-receber',
    'rel:estoque', 'rel:estoque-sem-custo', 'rel:pneus-estoque', 'rel:pneus', 'rel:resultado-placa', 'rel:despesa-placa',
    'rel:clientes', 'rel:parceiros', 'rel:pendencias', 'rel:frota']);

UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'pneus:editar',
    ARRAY['pneus:cadastrar', 'pneus:romaneio', 'pneus:inutilizar', 'pneus:retorno_estoque']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'ajudas_motoristas', ARRAY['corretores', 'corretores:valores']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'propostas:editar', ARRAY['propostas:dizeres']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'ajudas_motoristas:editar', ARRAY['corretores:editar']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'ajudas_motoristas:excluir', ARRAY['corretores:excluir']);
UPDATE perfis SET permissoes = pg_temp.conceder(permissoes, 'relatorios', ARRAY[
    'rel:faturamento', 'rel:lucro-empresa', 'rel:lucro-parceiros', 'rel:a-pagar', 'rel:a-receber', 'rel:pagar-receber',
    'rel:estoque', 'rel:estoque-sem-custo', 'rel:pneus-estoque', 'rel:pneus', 'rel:resultado-placa', 'rel:despesa-placa',
    'rel:clientes', 'rel:parceiros', 'rel:pendencias', 'rel:frota']);
