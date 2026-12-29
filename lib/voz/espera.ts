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
