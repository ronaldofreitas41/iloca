-- Rodar UMA vez na produção, ANTES de publicar o cadastros-service novo.
SET search_path TO iloca_cadastros;

-- Margem de perda separada da margem de venda.
ALTER TABLE estoque ADD COLUMN IF NOT EXISTS margem_perda VARCHAR(45) DEFAULT '0';
-- Itens "Interno" guardavam a margem de perda no campo margem.
UPDATE estoque SET margem_perda = margem, margem = '0', finalidade = 'venda' WHERE finalidade = 'uso';
-- Custo do item = maior entre os 3 últimos custos de entrada (sem histórico, mantém o atual).
UPDATE estoque e SET custo_unitario = u.custo
FROM (SELECT empresa_id, estoque_id, MAX(custo_unitario) AS custo
      FROM (SELECT empresa_id, estoque_id, custo_unitario,
                   ROW_NUMBER() OVER (PARTITION BY empresa_id, estoque_id ORDER BY id DESC) AS n
            FROM estoque_movimentacoes WHERE tipo = 'entrada' AND custo_unitario > 0) x
      WHERE n <= 3 GROUP BY empresa_id, estoque_id) u
WHERE e.empresa_id = u.empresa_id AND e.id = u.estoque_id;
