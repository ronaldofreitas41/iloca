export const CHAVE_TEMA = "iloca_tema";

/**
 * Roda no HTML, antes da primeira pintura, para a tela não piscar no tema errado.
 * O padrão é o tema escuro; o claro só vale para quem clicou para trocar (fica salvo como "claro").
 */
export const SCRIPT_TEMA = `try{document.documentElement.classList.toggle("dark",localStorage.getItem("${CHAVE_TEMA}")!=="claro")}catch(e){document.documentElement.classList.add("dark")}`;
