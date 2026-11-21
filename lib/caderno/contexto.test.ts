import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolverContexto } from "./contexto";

const FIX = path.join(__dirname, "..", "biblioteca", "__fixtures__");

describe("resolverContexto", () => {
  it("verbete", () => {
    expect(resolverContexto("/biblioteca/v/verdadeira-vontade", null, FIX)).toEqual({ tipo: "verbete", slug: "verdadeira-vontade", titulo: "Verdadeira Vontade", href: "/biblioteca/v/verdadeira-vontade" });
  });
  it("trecho com âncora válida daquele capítulo", () => {
    expect(resolverContexto("/biblioteca/textos/liber-al/1", "I-40", FIX)).toEqual({ tipo: "trecho", slug: "liber-al", cap: 1, ancora: "I-40", titulo: "Liber AL vel Legis I:40", href: "/biblioteca/textos/liber-al/1#I-40" });
  });
  it("sem âncora, ou âncora que não existe no capítulo, vira capítulo", () => {
    const cap = { tipo: "capitulo", slug: "liber-al", cap: 1, titulo: "Liber AL vel Legis · cap. 1", href: "/biblioteca/textos/liber-al/1" };
    expect(resolverContexto("/biblioteca/textos/liber-al/1", null, FIX)).toEqual(cap);
    expect(resolverContexto("/biblioteca/textos/liber-al/1", "ZZ-9", FIX)).toEqual(cap);
  });
  it("ficha do livro", () => {
    expect(resolverContexto("/biblioteca/textos/liber-al", null, FIX)).toEqual({ tipo: "livro", slug: "liber-al", titulo: "Liber AL vel Legis", href: "/biblioteca/textos/liber-al" });
  });
  it.each([
    "/templo",
    "/biblioteca",
    "/biblioteca/textos/liber-al/999",
    "/biblioteca/textos/liber-al/0",
    "/biblioteca/textos/../etc/1",
    "/biblioteca/v/nao-existe",
    "/biblioteca/v/NAO",
    "https://x.dev/biblioteca/v/verdadeira-vontade",
    "",
  ])("sem contexto: %s", (c) => {
    expect(resolverContexto(c, null, FIX)).toBeNull();
  });
});
