import { describe, expect, it } from "vitest";
import { contextoPessoal, sistemaFixo } from "./prompt";

describe("contextoPessoal", () => {
  it("sem tiragem, o contexto não tem a seção do ritual", () => {
    expect(contextoPessoal("Iara", null, 1)).not.toContain("Tiragem de hoje");
    expect(contextoPessoal("Iara", null, 1, null)).not.toContain("Tiragem de hoje");
  });

  it("com tiragem, traz a carta e o céu do dia", () => {
    const t = contextoPessoal("Iara", null, 1, { titulo: "A Torre, invertida", ceu: "Lua cheia em Touro. O tema é firmeza." });
    expect(t).toContain("## Tiragem de hoje");
    expect(t).toContain("A Torre, invertida");
    expect(t).toContain("Lua cheia em Touro.");
  });

  it("a seção da tiragem vem depois da seção pessoal já existente", () => {
    const t = contextoPessoal("Iara", null, 3, { titulo: "O Louco", ceu: "x" });
    expect(t.indexOf("## Quem pergunta")).toBeLessThan(t.indexOf("## Tiragem de hoje"));
  });
});

describe("sistemaFixo", () => {
  it("manda tratar a tiragem como dada e não prever", () => {
    const s = sistemaFixo();
    expect(s).toContain("Tiragem de hoje");
    expect(s).toMatch(/não (afirme|diga) outra carta/i);
  });
});
