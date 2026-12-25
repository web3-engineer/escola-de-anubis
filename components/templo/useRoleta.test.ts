import { describe, expect, it } from "vitest";
import { casaNoAlto, giroDaCasa } from "./useRoleta";

describe("a roleta", () => {
  it("a casa escolhida é a que está no alto, para os dois lados e depois de várias voltas", () => {
    expect(casaNoAlto(0, 30)).toBe(0);
    expect(casaNoAlto(-12, 30)).toBe(1);
    expect(casaNoAlto(12, 30)).toBe(29);
    expect(casaNoAlto(-720 - 24, 30)).toBe(2);
    expect(casaNoAlto(5, 30)).toBe(0);
  });
  it("vai pelo caminho mais curto e chega na casa pedida", () => {
    for (const total of [28, 29, 30, 31]) for (let n = 0; n < total; n++) for (const de of [0, 170, -950, 1234.5]) {
      const alvo = giroDaCasa(n, total, de);
      expect(casaNoAlto(alvo, total)).toBe(n);
      expect(Math.abs(alvo - de)).toBeLessThanOrEqual(180.001);
    }
  });
});
