import { describe, expect, it } from "vitest";
import { espessuraLombada, tituloCurto } from "./capa";

describe("capa", () => {
  it("título curto: tira o original entre parênteses e o subtítulo depois de dois-pontos", () => {
    expect(tituloCurto("O Caibalion (The Kybalion)")).toBe("O Caibalion");
    expect(tituloCurto("Números: seu poder oculto e suas virtudes místicas (Numbers: Their Occult Power)")).toBe("Números");
    expect(tituloCurto("Sefer Yetzirah (O Livro da Formação)")).toBe("Sefer Yetzirah");
    expect(tituloCurto("Liber AL vel Legis (O Livro da Lei)")).toBe("Liber AL vel Legis");
    expect(tituloCurto("The Kybalion / A Study of The Hermetic Philosophy")).toBe("The Kybalion");
    expect(tituloCurto("Isis unveiled; a master-key")).toBe("Isis unveiled");
    expect(tituloCurto("Simples")).toBe("Simples");
  });

  it("espessura da lombada cresce com as páginas, entre 18 e 44 px; sem páginas, 28", () => {
    expect(espessuraLombada(14)).toBe(18);
    expect(espessuraLombada(120)).toBeGreaterThan(espessuraLombada(70));
    expect(espessuraLombada(2000)).toBe(44);
    expect(espessuraLombada(undefined)).toBe(28);
  });
});
