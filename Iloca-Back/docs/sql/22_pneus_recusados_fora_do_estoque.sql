-- Pneus recusados na reforma que continuaram como "estoque" (correção de dados, rodar UMA vez).
-- Não mexe em pneu que depois foi devolvido ao estoque manualmente ou voltou reformado.
SET search_path TO iloca_cadastros;

UPDATE pneus p SET situacao = 'recusado', status = 'recusado'
WHERE p.situacao = 'estoque'
  AND (SELECT i.resultado FROM romaneio_itens i
       WHERE i.empresa_id = p.empresa_id AND i.pneu_id = p.id AND i.resultado IS NOT NULL
       ORDER BY i.id DESC LIMIT 1) = 'recusado'
  AND NOT EXISTS (SELECT 1 FROM pneus_historico h
       WHERE h.empresa_id = p.empresa_id AND h.pneu_id = p.id AND h.tipo = 'retorno_estoque'
         AND h.data > (SELECT MAX(r.data) FROM pneus_historico r
                       WHERE r.empresa_id = p.empresa_id AND r.pneu_id = p.id AND r.tipo = 'retorno_reforma'));
