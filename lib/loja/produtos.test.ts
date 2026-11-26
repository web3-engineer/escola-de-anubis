import { describe, expect, it } from "vitest";
import anuncios from "@/docs/loja/anuncios-pendentes.json";
import { PRODUTOS } from "./produtos";

describe("catálogo afiliado", () => {
  it("preserva o vínculo entre anúncio, link e imagem conferidos", () => {
    const porLink = new Map(anuncios.map((a) => [a.url, a]));
    expect(new Set(PRODUTOS.map((p) => p.afiliado)).size).toBe(PRODUTOS.length);
    for (const p of PRODUTOS) {
      const anuncio = porLink.get(p.afiliado);
      expect(anuncio, p.nome).toBeDefined();
      expect(anuncio?.itemid).toBe(p.id);
      expect(anuncio && "nome_conferido" in anuncio && anuncio.nome_conferido).toBeTruthy();
      expect(anuncio && "imagem_conferida" in anuncio ? anuncio.imagem_conferida : null).toBe(p.imagem);
    }
  });
});
