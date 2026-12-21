-- Veículos cadastrados antes da IL-116 ficaram sem o código automático da frota (FRT-000001).
-- A OS agora busca por código, placa ou identificação: este script dá código a esses veículos,
-- continuando a numeração de cada empresa (sem repetir número já usado) e avança o contador
-- (sequencias) para os próximos cadastros seguirem dali. Pode rodar mais de uma vez.
-- Conferência antes (esperado em 20/12/2026: 29 de 39 sem código):
--   SELECT empresa_id, count(*) FROM iloca_cadastros.equipamentos WHERE coalesce(frota, '') = '' GROUP BY 1;

BEGIN;

LOCK TABLE iloca_cadastros.sequencias IN EXCLUSIVE MODE;

WITH base AS (
    -- maior número já em uso por empresa: o contador ou um FRT-nnnnnn gravado
    SELECT e.empresa_id,
           greatest(coalesce(max(s.ultimo), 0),
                    coalesce(max(substring(e.frota FROM '^FRT-(\d+)$')::bigint), 0)) AS ultimo
      FROM iloca_cadastros.equipamentos e
      LEFT JOIN iloca_cadastros.sequencias s ON s.empresa_id = e.empresa_id AND s.nome = 'FRT'
     GROUP BY e.empresa_id
), sem_codigo AS (
    SELECT e.id, e.empresa_id,
           b.ultimo + row_number() OVER (PARTITION BY e.empresa_id ORDER BY e.id) AS numero
      FROM iloca_cadastros.equipamentos e
      JOIN base b ON b.empresa_id = e.empresa_id
     WHERE coalesce(e.frota, '') = ''
)
UPDATE iloca_cadastros.equipamentos e
   SET frota = 'FRT-' || lpad(sc.numero::text, 6, '0')
  FROM sem_codigo sc
 WHERE sc.id = e.id;

-- contador = maior FRT de cada empresa
INSERT INTO iloca_cadastros.sequencias (empresa_id, nome, ultimo)
SELECT empresa_id, 'FRT', max(substring(frota FROM '^FRT-(\d+)$')::bigint)
  FROM iloca_cadastros.equipamentos
 WHERE frota ~ '^FRT-\d+$'
 GROUP BY empresa_id
ON CONFLICT (empresa_id, nome) DO UPDATE SET ultimo = greatest(iloca_cadastros.sequencias.ultimo, excluded.ultimo);

COMMIT;

-- Conferência depois (esperado: nenhum sem código e nenhum código repetido):
--   SELECT count(*) FROM iloca_cadastros.equipamentos WHERE coalesce(frota, '') = '';
--   SELECT empresa_id, frota, count(*) FROM iloca_cadastros.equipamentos GROUP BY 1, 2 HAVING count(*) > 1;
