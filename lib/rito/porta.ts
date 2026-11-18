import "server-only";

/**
 * Porta aberta: enquanto PORTA_ABERTA=1, quem chega pode atravessar sem código de convite (os primeiros da casa).
 * Desligar é tirar a variável e publicar de novo: o convite volta a ser obrigatório.
 */
export const portaAberta = () => process.env.PORTA_ABERTA === "1";

/** Valor do cookie do convite para quem entrou pela porta aberta. Forjá-lo com a porta fechada não abre nada. */
export const SEM_CONVITE = "SEM-CONVITE";
