// Fornecedor e parceiro são cadastros separados; o que os distingue é o campo tipo_cadastro.
export type TipoCadastro = "fornecedor" | "parceiro";

/** Registro sem tipo (ou antigo) conta como parceiro, até ser movido para Fornecedores. */
export const tipoDoCadastro = (registro: { tipo_cadastro?: string | null }): TipoCadastro =>
  registro.tipo_cadastro?.trim().toLowerCase() === "fornecedor" ? "fornecedor" : "parceiro";
