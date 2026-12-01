-- Itens cadastrados sem código não podiam ser movimentados. Códigos "EST-I..." (pelo id) não colidem com os gerados pelo sistema.
UPDATE estoque SET codigo = 'EST-I' || LPAD(id::text, 6, '0'), atualizado_em = now()
 WHERE codigo IS NULL OR BTRIM(codigo) = '';
