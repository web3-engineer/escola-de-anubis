import { describe, expect, it } from "vitest";
import { aceso, alcance, CHEGADA, fioDoCaminho, ladoALado, type Caixa } from "./fio";

const DEITADO: Caixa[] = [0, 1, 2].map((i) => ({ x: i * 324, y: 0, w: 300, h: 320 }));
const EM_PE: Caixa[] = [0, 1, 2].map((i) => ({ x: 0, y: i * 500, w: 350, h: 300 }));

/** O primeiro e o último ponto de um traço, na lista. Só M, H, V e A, todos absolutos. */
function pontas(d: string, c: Caixa) {
  let [x, y] = [0, 0];
  let de: number[] | null = null;
  for (const [, letra, resto] of d.matchAll(/([MHVA])([^MHVA]*)/g)) {
    const n = resto!.trim().split(/[ ,]+/).map(Number);
    if (letra === "H") x = n[0]!;
    else if (letra === "V") y = n[0]!;
    else [x, y] = n.slice(-2) as [number, number];
    de ??= [x + c.x, y + c.y];
  }
  return { de: de!, ate: [x + c.x, y + c.y] };
}

describe("fio do caminho", () => {
  it.each([["lado a lado", DEITADO], ["empilhados", EM_PE]])("%s: é um fio só, sem emenda solta", (_, caixas) => {
    const pecas = fioDoCaminho(caixas).flatMap((t, i) => [pontas(t.entrada, caixas[i]!), pontas(t.borda, caixas[i]!)]);
    pecas.slice(1).forEach((p, i) => expect(p.de).toEqual(pecas[i]!.ate));
  });
  it("sabe quando os cartões estão lado a lado", () => {
    expect(ladoALado(DEITADO)).toBe(true);
    expect(ladoALado(EM_PE)).toBe(false);
  });
  it("acende um cartão de cada vez, e no fim os três", () => {
    expect(aceso(0, 0)).toEqual({ entrada: 0, borda: 0 });
    expect(aceso(1 + CHEGADA, 0).borda).toBeCloseTo(1);
    expect(aceso(1 + CHEGADA, 1)).toEqual({ entrada: 0, borda: 0 });
    [0, 1, 2].forEach((i) => expect(aceso(3 * (1 + CHEGADA), i).borda).toBeCloseTo(1));
  });
  it("no celular desce com a leitura e nunca volta atrás de onde a pessoa está", () => {
    const passos = [-200, 0, 150, 300, 500, 800, 1300].map((l) => alcance(EM_PE, l));
    expect(passos[0]).toBe(0);
    expect([...passos].sort((a, b) => a - b)).toEqual(passos);
    expect(passos.at(-1)).toBeCloseTo(3 * (1 + CHEGADA));
  });
});
