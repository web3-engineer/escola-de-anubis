import { describe, expect, it } from "vitest";
import { caminhoFase, diasDoMes } from "./vigilia";

describe("caminhoFase", () => {
  it("lua cheia é o disco inteiro e lua nova não tem área iluminada", () => {
    expect(caminhoFase(0.5, 10)).toEqual({ d: "M0 -10 A10 10 0 0 1 0 10 A10 10 0 0 1 0 -10 Z", espelhar: false });
    expect(caminhoFase(0, 10)).toEqual({ d: "M0 -10 A10 10 0 0 1 0 10 A10 10 0 0 0 0 -10 Z", espelhar: false });
  });

  it("minguante espelha a crescente", () => {
    expect(caminhoFase(0.75, 10).espelhar).toBe(true);
    expect(caminhoFase(0.75, 10).d).toBe(caminhoFase(0.25, 10).d);
    expect(caminhoFase(0.25, 10).espelhar).toBe(false);
  });

  it("quarto crescente tem o terminador reto (elipse de raio 0)", () => {
    expect(caminhoFase(0.25, 10).d).toContain("A0 10");
  });
});

describe("diasDoMes", () => {
  it("fevereiro de 2026 tem 28 dias e marca só os dias feitos", () => {
    const d = diasDoMes("2026-02", ["2026-02-03", "2026-02-04"]);
    expect(d).toHaveLength(28);
    expect(d.filter((x) => x.feito).map((x) => x.dia)).toEqual([3, 4]);
  });

  it("fevereiro de 2028 (bissexto) tem 29 dias", () => {
    expect(diasDoMes("2028-02", [])).toHaveLength(29);
  });

  it("ignora dias de outro mês", () => {
    expect(diasDoMes("2026-02", ["2026-03-01", "2026-01-31"]).some((x) => x.feito)).toBe(false);
  });

  it("a fase vai de 0 a 1 e cresce ao longo do mês lunar", () => {
    const d = diasDoMes("2026-11", []);
    for (const x of d) {
      expect(x.fase).toBeGreaterThanOrEqual(0);
      expect(x.fase).toBeLessThanOrEqual(1);
    }
    // Lua cheia em 24/11/2026 (ao meio-dia UTC a fase está a 178°) e lua nova em 9/11.
    expect(Math.abs(d[23]!.fase - 0.5)).toBeLessThan(0.1);
    expect(d[8]!.fase).toBeLessThan(0.1);
  });

  it("mês fora do formato é um erro claro", () => {
    expect(() => diasDoMes("2026/11", [])).toThrow(/mês/i);
  });
});
