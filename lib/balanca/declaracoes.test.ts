import { describe, expect, it } from "vitest";
import { listarDeclaracoes } from "./declaracoes";

describe("declarações da fórmula 125", () => {
  it("tem exatamente 42 declarações numeradas de 1 a 42, sem texto vazio", () => {
    const d = listarDeclaracoes();
    expect(d).toHaveLength(42);
    expect(d.map((x) => x.n)).toEqual(Array.from({ length: 42 }, (_, i) => i + 1));
    for (const x of d) for (const k of ["juiz", "invocacao", "original", "texto"] as const) expect(x[k].trim()).not.toBe("");
  });

  it("traz a invocação pronta, sem lugar quando Budge não dá (8 e 28)", () => {
    const d = listarDeclaracoes();
    for (const x of d) {
      expect(x.invocacao.startsWith("Ó ")).toBe(true);
      expect(x.invocacao.endsWith(",")).toBe(true);
      expect(x.invocacao).not.toContain("que vens de —");
      expect(x.invocacao).not.toMatch(/\bde [oa] /);
    }
    expect(d.filter((x) => x.lugar === "").map((x) => x.n)).toEqual([8, 28]);
  });
});
