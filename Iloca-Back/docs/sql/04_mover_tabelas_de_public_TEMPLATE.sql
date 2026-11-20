-- TEMPLATE para mover tabelas JÁ EXISTENTES de public para os schemas dos serviços. NÃO EXECUTAR sem revisar.
-- ALTER TABLE ... SET SCHEMA é uma operação de metadado: preserva dados, índices, constraints e sequences (owned by).
-- ATENÇÃO: a tabela "sequencias" existe em vários serviços (cadastros, comercial, operacao, financeiro, alertas). Num único
-- schema public só pode existir UMA; descubra com 00_diagnostico_readonly.sql o que realmente existe antes de decidir.
-- FKs entre serviços não existem no modelo (database-per-service); se o banco atual tiver, elas precisam ser revistas.
-- O script termina em ROLLBACK de propósito: troque por COMMIT somente após revisar o resultado.
BEGIN;

-- iloca_iam
-- ALTER TABLE public.empresas SET SCHEMA iloca_iam;
-- ALTER TABLE public.usuarios SET SCHEMA iloca_iam;
-- ALTER TABLE public.perfis SET SCHEMA iloca_iam;
-- ALTER TABLE public.login_tentativas SET SCHEMA iloca_iam;

-- iloca_cadastros
-- ALTER TABLE public.sequencias SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.clientes SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.parceiros SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.funcionarios SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.equipamentos SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.equipamento_fotos SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.implementos SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.estoque SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.estoque_movimentacoes SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.pneus SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.pneus_historico SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.romaneios SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.romaneio_itens SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.pneu_pendencias SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.checklists SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.checklist_itens SET SCHEMA iloca_cadastros;
-- ALTER TABLE public.configuracoes SET SCHEMA iloca_cadastros;

-- iloca_comercial
-- ALTER TABLE public.sequencias SET SCHEMA iloca_comercial;
-- ALTER TABLE public.propostas SET SCHEMA iloca_comercial;
-- ALTER TABLE public.proposta_frases SET SCHEMA iloca_comercial;
-- ALTER TABLE public.tabelas_precos SET SCHEMA iloca_comercial;
-- ALTER TABLE public.prazos SET SCHEMA iloca_comercial;
-- ALTER TABLE public.contratos SET SCHEMA iloca_comercial;
-- ALTER TABLE public.contrato_equipamentos SET SCHEMA iloca_comercial;

-- iloca_operacao
-- ALTER TABLE public.sequencias SET SCHEMA iloca_operacao;
-- ALTER TABLE public.medicoes SET SCHEMA iloca_operacao;
-- ALTER TABLE public.mobilizacoes SET SCHEMA iloca_operacao;
-- ALTER TABLE public.manutencoes SET SCHEMA iloca_operacao;
-- ALTER TABLE public.revisoes SET SCHEMA iloca_operacao;
-- ALTER TABLE public.vendas SET SCHEMA iloca_operacao;
-- ALTER TABLE public.venda_itens SET SCHEMA iloca_operacao;
-- ALTER TABLE public.nfs SET SCHEMA iloca_operacao;
-- ALTER TABLE public.nf_itens SET SCHEMA iloca_operacao;
-- ALTER TABLE public.seguros SET SCHEMA iloca_operacao;
-- ALTER TABLE public.tratativas SET SCHEMA iloca_operacao;

-- iloca_financeiro
-- ALTER TABLE public.sequencias SET SCHEMA iloca_financeiro;
-- ALTER TABLE public.despesas SET SCHEMA iloca_financeiro;
-- ALTER TABLE public.contas_receber SET SCHEMA iloca_financeiro;
-- ALTER TABLE public.contas_bancarias SET SCHEMA iloca_financeiro;
-- ALTER TABLE public.movimentacoes_bancarias SET SCHEMA iloca_financeiro;
-- ALTER TABLE public.investimentos SET SCHEMA iloca_financeiro;
-- ALTER TABLE public.ajudas_motorista SET SCHEMA iloca_financeiro;
-- ALTER TABLE public.prejuizos SET SCHEMA iloca_financeiro;

-- iloca_alertas
-- ALTER TABLE public.sequencias SET SCHEMA iloca_alertas;
-- ALTER TABLE public.pendencias_manuais SET SCHEMA iloca_alertas;

-- iloca_documentos

-- iloca_auditoria
-- ALTER TABLE public.auditoria SET SCHEMA iloca_auditoria;

ROLLBACK; -- trocar por COMMIT depois de revisar
