import { describe, expect, it } from "vitest";
import { criarColetor } from "./entropia";

describe("criarColetor", () => {
  it("gestos diferentes dão entropia diferente", () => {
    const a = criarColetor();
    a.registrar(1, 2, 10);
    a.registrar(5, 9, 40);
    const b = criarColetor();
    b.registrar(7, 3, 12);
    b.registrar(2, 2, 55);
    expect(a.resultado()).not.toBe(b.resultado());
  });

  it("o mesmo gesto dá a mesma entropia (o resultado vem do movimento, não do acaso)", () => {
    const a = criarColetor();
    const b = criarColetor();
    for (const c of [a, b]) {
      c.registrar(3, 4, 5);
      c.registrar(6, 8, 21);
    }
    expect(a.resultado()).toBe(b.resultado());
  });

  it("a ordem dos pontos importa", () => {
    const a = criarColetor();
    a.registrar(1, 1, 1);
    a.registrar(2, 2, 2);
    const b = criarColetor();
    b.registrar(2, 2, 2);
    b.registrar(1, 1, 1);
    expect(a.resultado()).not.toBe(b.resultado());
  });

  it("sem nenhum toque, o resultado ainda é não vazio e varia", () => {
    const a = criarColetor().resultado();
    const b = criarColetor().resultado();
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});
