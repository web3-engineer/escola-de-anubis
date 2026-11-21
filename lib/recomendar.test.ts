import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import type { VerbeteResumo } from "@/lib/biblioteca/carregar";
import { recomendarVerbete, tagsDaPessoa } from "./recomendar";

const v = (slug: string, titulo: string, tags: string[]): VerbeteResumo => ({ slug, titulo, tradicao: "egito", natureza: "historico", resumo: "", tags });
// Lua em Escorpião, Sol em Capricórnio.
const mapa = calcularMapa({ data: "1985-01-15", hora: "14:30", lat: -3.717, lon: -38.543, fusoIana: "America/Fortaleza" });

describe("recomendarVerbete", () => {
  it("as tags da pessoa vêm do Sol, Lua, Asc, casas e capítulo", () => {
    const t = tagsDaPessoa(mapa, 3);
    expect(t).toContain("signo:capricornio");
    expect(t).toContain("signo:escorpiao");
    expect(t).toContain("capitulo:3");
    expect(t.some((x) => x.startsWith("casa:"))).toBe(true);
  });

  it("escolhe o verbete com mais tags em comum; empate → ordem alfabética", () => {
    const lista = [
      v("b", "Bruma", ["signo:escorpiao"]),
      v("pesagem", "Pesagem do Coração", ["signo:escorpiao", "capitulo:3"]),
      v("a", "Árvore", ["signo:escorpiao", "capitulo:3"]),
      v("z", "Zênite", ["signo:aries"]),
    ];
    expect(recomendarVerbete(mapa, 3, lista)?.slug).toBe("a");
  });

  it("mapa sem hora não quebra (sem casas); lista vazia → null", () => {
    const semHora = calcularMapa({ data: "1985-01-15", hora: null, lat: -3.717, lon: -38.543, fusoIana: "America/Fortaleza" });
    expect(tagsDaPessoa(semHora, 1).some((x) => x.startsWith("casa:"))).toBe(false);
    expect(recomendarVerbete(semHora, 1, [v("x", "X", ["capitulo:1"])])?.slug).toBe("x");
    expect(recomendarVerbete(mapa, 3, [])).toBeNull();
  });
});
