import { describe, expect, it } from "vitest";
import { lugar, PASSOS, TOTAL, type Passo } from "./embaralhar";

const todas = (p: Passo, escolhida?: number) => Array.from({ length: TOTAL }, (_, i) => lugar(i, p, escolhida));

describe("a coreografia do baralho", () => {
  it("começa com as cartas juntas, em tamanho grande", () => {
    for (const c of todas("pronto")) {
      expect(c.scale).toBe(1);
      expect(Math.abs(c.x)).toBeLessThan(0.03);
      expect(c.rotate).toBe(0);
    }
  });
  it("corta em dois maços iguais, e a cascata junta tudo outra vez", () => {
    for (const p of ["corte", "corte2"] as const) {
      const c = todas(p);
      expect(c.filter((x) => x.x < 0)).toHaveLength(11);
      expect(c.filter((x) => x.x > 0)).toHaveLength(11);
    }
    for (const c of todas("cascata")) expect(Math.abs(c.x)).toBeLessThan(0.03);
  });
  it("cabe na tela do celular em todos os passos", () => {
    // Carta de 260 px numa tela de 375: meia tela é 0,72 da largura da carta.
    for (const p of PASSOS) {
      for (const c of todas(p)) {
        const r = (Math.abs(c.rotate) * Math.PI) / 180;
        const meiaLargura = (c.scale * (Math.cos(r) + 1.5 * Math.sin(r))) / 2;
        expect(Math.abs(c.x) + meiaLargura, p).toBeLessThan(0.82);
      }
    }
  });
  it("só a carta sorteada vem para a frente, do tamanho grande", () => {
    const c = todas("escolhida", 8);
    expect(c[8]).toMatchObject({ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 });
    expect(c.filter((x) => x.opacity === 0)).toHaveLength(TOTAL - 1);
    expect(Math.max(...c.map((x) => x.z))).toBe(c[8]!.z);
  });
});
