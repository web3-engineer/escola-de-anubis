import { describe, expect, it } from "vitest";
import { inclinacao, textoDaBalanca } from "./inclinacao";

describe("inclinacao", () => {
  it("6 graus por declaração que pesou", () => {
    expect([0, 1, 2, 3].map(inclinacao)).toEqual([0, 6, 12, 18]);
  });
  it("limita fora de 0..3", () => {
    expect(inclinacao(-2)).toBe(0);
    expect(inclinacao(9)).toBe(18);
  });
});

describe("textoDaBalanca", () => {
  it("descreve a balança por extenso", () => {
    expect(textoDaBalanca(0)).toBe("A balança ficou em equilíbrio.");
    expect(textoDaBalanca(1)).toBe("Pesou uma declaração.");
    expect(textoDaBalanca(2)).toBe("Pesaram duas declarações.");
    expect(textoDaBalanca(3)).toBe("Pesaram três declarações.");
  });
});
