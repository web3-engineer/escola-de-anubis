/** Quantas vezes o baralho abre por dia local. O mesmo número está no banco (ritual_tirar), que é quem recusa. */
export const TIRAGENS_POR_DIA = 12;

export const MENSAGEM_LIMITE = `Você já tirou as ${TIRAGENS_POR_DIA} cartas de hoje. O baralho reabre amanhã.`;

export function cartasRestantes(feitas: number): number {
  return Math.max(0, TIRAGENS_POR_DIA - feitas);
}
