import { describe, expect, it } from "vitest";
import { declaracoesDaPosicao, posicaoDoCiclo } from "./ciclo";

describe("ciclo das pesagens", () => {
  it("percorre as 42 em 14 pesagens e recomeça", () => {
    expect(posicaoDoCiclo(0)).toBe(0);
    expect(posicaoDoCiclo(13)).toBe(13);
    expect(posicaoDoCiclo(14)).toBe(0);
    expect(declaracoesDaPosicao(2).map((d) => d.n)).toEqual([7, 8, 9]);
    expect(declaracoesDaPosicao(13).map((d) => d.n)).toEqual([40, 41, 42]);
  });

  it("posicaoDoCiclo aceita negativos e recusa não inteiros", () => {
    expect(posicaoDoCiclo(-1)).toBe(13);
    expect(posicaoDoCiclo(-14)).toBe(0);
    expect(() => posicaoDoCiclo(1.5)).toThrow(RangeError);
    expect(() => posicaoDoCiclo(NaN)).toThrow(RangeError);
  });

  it("declaracoesDaPosicao recusa posição inválida", () => {
    for (const p of [-1, 14, 1.5, NaN]) expect(() => declaracoesDaPosicao(p)).toThrow(RangeError);
  });
});
