import { describe, expect, it } from "vitest";
import fs from "node:fs";
import matter from "gray-matter";
import { ARQUIVO_DECLARACOES, lerDeclaracoes, listarDeclaracoes } from "./declaracoes";

const real = matter(fs.readFileSync(ARQUIVO_DECLARACOES, "utf8")).data.declaracoes as Record<string, unknown>[];
const arquivo = (itens: unknown[]) => matter.stringify("", { declaracoes: itens });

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

  it("o carregador recusa campo ausente, n duplicado e 41 itens", () => {
    expect(() => lerDeclaracoes(arquivo(real))).not.toThrow();
    const semTexto = real.map((d, i) => (i === 4 ? { n: d.n, juiz: d.juiz, lugar: d.lugar, invocacao: d.invocacao, original: d.original } : d));
    expect(() => lerDeclaracoes(arquivo(semTexto))).toThrow(/declaração 5.*texto/);
    const duplicado = real.map((d, i) => (i === 9 ? { ...d, n: 3 } : d));
    expect(() => lerDeclaracoes(arquivo(duplicado))).toThrow(/n deveria ser/);
    expect(() => lerDeclaracoes(arquivo(real.slice(0, 41)))).toThrow(/42/);
    expect(() => lerDeclaracoes("---\ntitulo: x\n---\n")).toThrow(/declaracoes/);
  });

  it("devolve lista congelada", () => {
    expect(Object.isFrozen(listarDeclaracoes())).toBe(true);
  });
});
