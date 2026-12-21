-- Ajusta os dados JÁ CADASTRADOS às regras novas (rodar uma vez, depois dos scripts 28 a 31).
-- Pode rodar mais de uma vez: cada UPDATE só pega o que ainda não está no padrão.
-- Rode primeiro os SELECTs de conferência; o resultado esperado em 20/12/2026 está anotado.

BEGIN;

-- 1) Acompanhamento de revisão: registros anteriores ao campo "origem", ligados a um veículo
--    e sem placa digitada, são da frota cadastrada -> não podem ser excluídos e vão para a aba Frota.
--    Conferência (esperado: 20 da MH3):
--    SELECT count(*) FROM iloca_operacao.revisoes
--     WHERE equipamento_id IS NOT NULL
--       AND coalesce(observacoes::jsonb->>'origem', '') = ''
--       AND coalesce(observacoes::jsonb->>'placaManual', '') = '';
UPDATE iloca_operacao.revisoes
   SET observacoes = (coalesce(observacoes, '{}')::jsonb || '{"origem": "frota"}'::jsonb)::text
 WHERE equipamento_id IS NOT NULL
   AND (observacoes IS NULL OR observacoes ~ '^\s*\{')
   AND coalesce(observacoes::jsonb->>'origem', '') = ''
   AND coalesce(observacoes::jsonb->>'placaManual', '') = '';

-- 2) OS: a data de conclusão agora é automática (preenchida só ao finalizar).
--    OS aberta com conclusão preenchida à mão fica sem ela (esperado: 1).
--    SELECT id, os_num, placa, en, sa FROM iloca_operacao.manutencoes WHERE status = 'aberta' AND sa IS NOT NULL;
UPDATE iloca_operacao.manutencoes SET sa = NULL WHERE status = 'aberta' AND sa IS NOT NULL;

-- 3) PDFs: o rodapé agora usa a cor secundária em todos os modelos, com texto branco por padrão.
--    Empresa com cor secundária clara ganha texto escuro no rodapé, para não ficar ilegível
--    (esperado: RL desenvolvimento, #fff76b). Pode ser trocado depois em Configurações.
--    SELECT id, nome, cor_secundaria FROM iloca_iam.empresas WHERE cor_secundaria ~ '^#[0-9a-fA-F]{6}$';
UPDATE iloca_iam.empresas
   SET cor_texto_rodape = '#1a1a1a'
 WHERE cor_texto_rodape IS NULL
   AND cor_secundaria ~ '^#[0-9a-fA-F]{6}$'
   AND (0.299 * ('x' || substr(cor_secundaria, 2, 2))::bit(8)::int
      + 0.587 * ('x' || substr(cor_secundaria, 4, 2))::bit(8)::int
      + 0.114 * ('x' || substr(cor_secundaria, 6, 2))::bit(8)::int) > 160;

COMMIT;
