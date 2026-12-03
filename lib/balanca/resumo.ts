import type { Pesagem, Resposta } from "./acoes";

/** Para cada declaração (n): quantas vezes foi pesada e quantas delas "pesou". Ordenado por n. */
export function resumoPorDeclaracao(pesagens: Pesagem[]): { n: number; vezes: number; pesou: number }[] {
  const mapa = new Map<number, { n: number; vezes: number; pesou: number }>();
  for (const p of pesagens) {
    for (const r of p.respostas) {
      const item = mapa.get(r.n) ?? { n: r.n, vezes: 0, pesou: 0 };
      item.vezes += 1;
      if (r.peso === "pesa") item.pesou += 1;
      mapa.set(r.n, item);
    }
  }
  return [...mapa.values()].sort((a, b) => a.n - b.n);
}

/** Quantas respostas "pesa" (0..3). */
export function pesos(respostas: Resposta[]): number {
  return respostas.filter((r) => r.peso === "pesa").length;
}
