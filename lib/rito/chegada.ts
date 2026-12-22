/**
 * Quem acabou de entrar: a animação da entrada termina no escuro e a primeira página de dentro se acende a partir dele.
 * Vale só na memória e por poucos segundos, para não acender de novo numa navegação qualquer.
 */
const VALE = 8000;
let marcada = -Infinity;
export const marcarChegada = () => {
  marcada = performance.now();
};
export const acabouDeChegar = () => performance.now() - marcada < VALE;
