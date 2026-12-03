import { describe, expect, it } from "vitest";
import { listarDeclaracoes } from "./declaracoes";

describe("declarações da fórmula 125", () => {
  it("tem exatamente 42 declarações numeradas de 1 a 42, sem texto vazio", () => {
    const d = listarDeclaracoes();
    expect(d).toHaveLength(42);
    expect(d.map((x) => x.n)).toEqual(Array.from({ length: 42 }, (_, i) => i + 1));
    for (const x of d) for (const k of ["juiz", "lugar", "original", "texto"] as const) expect(x[k].trim()).not.toBe("");
  });
});
