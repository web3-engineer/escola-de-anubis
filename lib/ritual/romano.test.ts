import { describe, expect, it } from "vitest";
import { romano } from "./romano";

describe("romano", () => {
  it("numera os 22 Arcanos Maiores, com o Louco em 0", () => {
    const esperado = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
    expect([...Array(22).keys()].map(romano)).toEqual(esperado);
  });

  it("recusa número negativo ou fora do baralho", () => {
    expect(() => romano(-1)).toThrow();
    expect(() => romano(22)).toThrow();
    expect(() => romano(1.5)).toThrow();
  });
});
