export const CHAVE_BARRA = "anubis:barra";
/** Script inline: a barra lateral já nasce do tamanho em que a pessoa a deixou, sem piscar. */
export const ROTEIRO_BARRA = `try{if(localStorage.getItem(${JSON.stringify(CHAVE_BARRA)})==="fina")document.documentElement.dataset.barra="fina"}catch(e){}`;
