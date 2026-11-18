import { describe, expect, it } from "vitest";
import { destinoDaAncora } from "./ancora";

describe("destinoDaAncora (links antigos com #âncora)", () => {
  const mapa = { "I-1": 1, "II-3": 2 };
  it("leva ao capítulo da âncora", () => expect(destinoDaAncora("liber-al", "#II-3", mapa)).toBe("/biblioteca/textos/liber-al/2#II-3"));
  it("âncora codificada", () => expect(destinoDaAncora("x", "#2.III-14", { "2.III-14": 5 })).toBe("/biblioteca/textos/x/5#2.III-14"));
  it("sem âncora ou âncora desconhecida fica na ficha", () => {
    expect(destinoDaAncora("liber-al", "", mapa)).toBeNull();
    expect(destinoDaAncora("liber-al", "#Z-9", mapa)).toBeNull();
  });
});
