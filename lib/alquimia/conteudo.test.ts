import { describe, expect, it } from "vitest";
import { lerTermo, listarFichas, pendentesRevisao } from "./fichas";

/** Sobre o conteúdo real em content/alquimia. */
describe("conteúdo da Alquimia", () => {
  it("Sala A tem fichas com contraindicações e fontes; o Termo existe", () => {
    const a = listarFichas("a");
    expect(a.length).toBeGreaterThanOrEqual(5);
    for (const f of a) {
      expect(f.contraindicacoes?.length, f.slug).toBeGreaterThan(0);
      expect(f.fontes.length, f.slug).toBeGreaterThan(0);
    }
    expect(lerTermo()).toContain("188");
  });
  it("Sala B fica fechada até o dono revisar", () => {
    expect(listarFichas("b")).toEqual([]);
    expect(pendentesRevisao()).toBe(3);
  });
});
