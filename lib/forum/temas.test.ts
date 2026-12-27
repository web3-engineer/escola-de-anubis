import { describe, expect, it } from "vitest";
import { enderecoTema, lerTemas } from "./temas";

describe("temas das publicações", () => {
  it("aceita somente até três temas conhecidos, sem duplicatas", () => {
    expect(lerTemas(["astrologia", "tarot", "egito"])).toEqual(["astrologia", "tarot", "egito"]);
    expect(lerTemas([])).toEqual([]);
    expect(lerTemas(["tarot", "tarot"])).toBeNull();
    expect(lerTemas(["tarot", "inexistente"])).toBeNull();
    expect(lerTemas(["tarot", "egito", "sonhos", "livros"])).toBeNull();
    expect(lerTemas("tarot")).toBeNull();
  });
  it("mantém a aba seguindo ao mudar ou limpar o tema", () => {
    expect(enderecoTema("tarot", true)).toBe("/forum?aba=seguindo&tema=tarot");
    expect(enderecoTema(undefined, true)).toBe("/forum?aba=seguindo");
    expect(enderecoTema("cristianismo-mistico")).toBe("/forum?tema=cristianismo-mistico");
  });
});
