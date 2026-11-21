import path from "node:path";
import { describe, expect, it } from "vitest";
import { capituloDaAncora, lerTexto, lerVerbete, listarObras, listarVerbetes } from "./carregar";

const RAIZ = path.join(__dirname, "__fixtures__");

describe("carregar biblioteca", () => {
  it("lista verbetes em ordem alfabética, com resumo e tags", () => {
    const v = listarVerbetes(RAIZ);
    expect(v.map((x) => x.slug)).toEqual(["hermes-trismegisto", "verdadeira-vontade"]);
    expect(v[1]).toMatchObject({ titulo: "Verdadeira Vontade", tradicao: "thelema", tags: ["capitulo:5", "signo:leao"] });
  });

  it("lê um verbete com corpo, fontes e relacionados; slug inexistente → null", () => {
    const v = lerVerbete("verdadeira-vontade", RAIZ)!;
    expect(v.corpo).toContain("não é capricho");
    expect(v.fontes[0]).toMatchObject({ autor: "Aleister Crowley", ano: 1904, link: "/biblioteca/textos/liber-al#I-40" });
    expect(v.relacionados).toEqual(["hermes-trismegisto"]);
    expect(lerVerbete("nao-existe", RAIZ)).toBeNull();
    expect(lerVerbete("../segredo", RAIZ)).toBeNull();
  });

  it("verbete e obra trazem a natureza", () => {
    expect(lerVerbete("verdadeira-vontade", RAIZ)!.natureza).toBe("tradicional");
    expect(listarVerbetes(RAIZ).map((v) => v.natureza)).toEqual(["historico", "tradicional"]);
    expect(lerTexto("liber-al", RAIZ)!.natureza).toBe("tradicional");
    expect(listarObras(RAIZ)[0]!.natureza).toBe("tradicional");
  });

  it("lê um texto-fonte por capítulos, com âncoras", () => {
    const t = lerTexto("liber-al", RAIZ)!;
    expect(t).toMatchObject({ titulo: "Liber AL vel Legis", autor: "Aleister Crowley", ano: 1904 });
    expect(t.capitulos[0]!.titulo).toBe("Capítulo I");
    expect(t.secoes.map((s) => s.ancora)).toEqual(["I-1", "I-40"]);
    expect(listarObras(RAIZ).map((o) => o.obra)).toEqual(["liber-al"]);
    expect(lerTexto("kybalion", RAIZ)).toBeNull();
  });

  it("livro tem estante, resumo e capítulos numerados; âncora aponta o capítulo", () => {
    const t = lerTexto("liber-al", RAIZ)!;
    expect(t.estante).toBe("magia");
    expect(t.imagem).toBe("/biblioteca/liber.jpg");
    expect(t.resumo).not.toBe("");
    expect(t.capitulos[0]!.n).toBe(1);
    expect(capituloDaAncora(t, "I-40")).toBe(1);
    expect(capituloDaAncora(t, "Z-9")).toBeNull();
    expect(listarObras(RAIZ)[0]).toMatchObject({ estante: "magia", resumo: "O livro recebido no Cairo em 1904." });
  });

  it("capa: caminho em /capas/, fonte e cor da lombada; capa fora de /capas/ ou cor inválida é ignorada", () => {
    const t = lerTexto("liber-al", RAIZ)!;
    expect(t).toMatchObject({ capa: "/capas/liber-al.webp", capaFonte: "https://archive.org/details/exemplo", capaCor: "#7a1f1f", capaTitulo: true });
    expect(listarObras(RAIZ)[0]).toMatchObject({ capa: "/capas/liber-al.webp", capaCor: "#7a1f1f" });
    const ruim = lerTexto("capa-ruim", path.join(RAIZ, "ruim"))!;
    expect(ruim.capa).toBeUndefined();
    expect(ruim.capaCor).toBeUndefined();
    expect(ruim.capaFonte).toBeUndefined();
    expect(ruim.capaTitulo).toBeUndefined();
  });

  it("estante inválida não publica", () => {
    expect(() => lerTexto("sem-estante", path.join(RAIZ, "ruim"))).toThrow(/estante/);
    expect(() => lerTexto("natureza-ruim", path.join(RAIZ, "ruim"))).toThrow(/natureza/);
    expect(() => lerVerbete("sem-natureza", path.join(RAIZ, "ruim"))).toThrow(/natureza/);
  });
});
