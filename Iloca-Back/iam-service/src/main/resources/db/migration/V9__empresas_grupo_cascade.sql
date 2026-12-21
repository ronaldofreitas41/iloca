-- Excluir o cliente (tenant) exclui junto as empresas secundárias do grupo (EmpresaPurgeService apaga a empresa por último).
-- Em produção a FK já é ON DELETE CASCADE (alterada manualmente); aqui só alinha. Pode rodar mais de uma vez.
ALTER TABLE empresas DROP CONSTRAINT IF EXISTS empresas_grupo_id_fkey;
ALTER TABLE empresas ADD CONSTRAINT empresas_grupo_id_fkey FOREIGN KEY (grupo_id) REFERENCES empresas (id) ON DELETE CASCADE;
