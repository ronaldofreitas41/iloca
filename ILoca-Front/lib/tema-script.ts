export const CHAVE_TEMA = "iloca_tema";

/** Roda no HTML, antes da primeira pintura, para a tela não piscar no tema errado. */
export const SCRIPT_TEMA = `try{if(localStorage.getItem("${CHAVE_TEMA}")==="escuro")document.documentElement.classList.add("dark")}catch(e){}`;
