/** O navegador espera cada pedido por no máximo um minuto (no iPhone, a rede corta aí de qualquer jeito). */
const MINUTO = 60_000;
/** O que a voz mais lenta leva por letra com o servidor cheio (medido nele: de 0,1 a 0,22 s). */
const POR_LETRA = 220;

/**
 * Pede a narração de um trecho. Um trecho longo pode levar mais de um minuto na primeira vez; o servidor segue lendo
 * mesmo se o pedido cai, e o pedido seguinte espera a mesma fala (ou já a encontra guardada).
 */
export async function pedirVoz(url: string, letras: number, buscar: (url: string, init: RequestInit) => Promise<Response> = fetch): Promise<Response> {
  for (let resta = Math.min(5, Math.ceil((letras * POR_LETRA) / MINUTO)); ; resta--) {
    try {
      return await buscar(url, { signal: AbortSignal.timeout(MINUTO) });
    } catch (e) {
      if (resta <= 1) throw e;
    }
  }
}

/** Quanto uma voz nova costuma levar por letra, até o aparelho medir por si. */
export const RITMO = 130;

/** Até onde vai a barra de preparo (0 a 1): 85% na hora prevista; depois, cada vez mais devagar, sem nunca dizer que acabou. */
export const andamento = (passou: number, previsto: number) =>
  passou <= previsto ? (0.85 * Math.max(0, passou)) / previsto : 0.85 + 0.14 * (1 - Math.exp((previsto - passou) / (3 * previsto)));

export function quantoFalta(passou: number, previsto: number): string {
  const s = (previsto - passou) / 1000;
  if (s <= 5) return "quase pronta";
  return s > 55 ? `cerca de ${Math.round(s / 60)} min` : `cerca de ${Math.ceil(s / 5) * 5} s`;
}
