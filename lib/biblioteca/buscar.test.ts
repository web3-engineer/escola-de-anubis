import path from "node:path";
import { describe, expect, it } from "vitest";
import { buscarBiblioteca, normalizar } from "./buscar";

const RAIZ = path.join(__dirname, "__fixtures__");

describe("buscarBiblioteca", () => {
  it("acha o verbete pelo título e o versículo pelo original, com href de âncora", () => {
    const r = buscarBiblioteca("vontade", 5, RAIZ);
    expect(r[0]).toMatchObject({ tipo: "verbete", slug: "verdadeira-vontade", href: "/biblioteca/v/verdadeira-vontade" });
    const t = buscarBiblioteca("do what thou wilt", 5, RAIZ);
    expect(t[0]).toMatchObject({ tipo: "texto", slug: "liber-al", ancora: "I-40", href: "/biblioteca/textos/liber-al/1#I-40" });
    expect(t[0]!.trecho).toContain("Faze o que tu queres");
  });

  it("ignora acento e caixa", () => {
    expect(buscarBiblioteca("HERMES trismegísto", 5, RAIZ)[0]!.titulo).toBe("Hermes Trismegisto");
    expect(normalizar("Manifestação")).toBe("manifestacao");
  });

  it("consulta vazia ou curta → []; respeita o limite", () => {
    expect(buscarBiblioteca("", 5, RAIZ)).toEqual([]);
    expect(buscarBiblioteca(" a ", 5, RAIZ)).toEqual([]);
    expect(buscarBiblioteca("de", 1, RAIZ)).toHaveLength(1);
  });
});
