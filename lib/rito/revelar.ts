/**
 * Quem acaba de tocar em "Revelar meu Selo" já confirmou: a página do Selo começa pela viagem, sem perguntar de novo.
 * Vive só na memória da aba: quem recarrega ou volta depois encontra o cartão que pergunta.
 */
let pedido = false;
export const pedirRevelacao = () => {
  pedido = true;
};
export const revelacaoPedida = () => pedido;
export const esquecerPedido = () => {
  pedido = false;
};
