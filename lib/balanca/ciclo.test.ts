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
});
