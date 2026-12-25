import { CORPOS, type Corpo, type Mapa } from "./tipos";
import { GLIFO_CORPO, NOME_CORPO } from "./nomes";

export type PontoDaRoda = { id: Corpo | "nodo"; glifo: string; nome: string; lon: number; /** 0 fica junto dos signos; 1 e 2 entram para o centro. */ nivel: number };

/** Quanto dois astros precisam estar afastados para caberem no mesmo nível, em graus. */
export const FOLGA = 11;

/** Os dez astros e o Nodo Norte, cada um no nível em que não encosta em outro. */
export function pontosDaRoda(mapa: Mapa): PontoDaRoda[] {
  const pontos = [
    ...CORPOS.map((c) => ({ id: c, glifo: `${GLIFO_CORPO[c]}︎`, nome: NOME_CORPO[c], lon: mapa.corpos[c].lon })),
    { id: "nodo" as const, glifo: "☊︎", nome: "Nodo Norte", lon: mapa.nodoNorte.lon },
  ].sort((a, b) => a.lon - b.lon);
  const postos: PontoDaRoda[] = [];
  const longe = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  for (const p of pontos) {
    // Mais para dentro, o mesmo ângulo vale menos espaço: a folga cresce.
    const nivel = [0, 1, 2].find((n) => postos.every((q) => q.nivel !== n || longe(p.lon, q.lon) >= FOLGA * [1, 1.2, 1.5][n]!)) ?? 2;
    postos.push({ ...p, nivel });
  }
  return postos;
}
