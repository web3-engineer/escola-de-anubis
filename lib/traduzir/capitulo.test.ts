import matter from "gray-matter";
import { describe, expect, it } from "vitest";
import { aplicarTraducao, capituloParaMd } from "./capitulo";

const cap = {
  titulo: 'Do "Todo": a Mente',
  secoes: [
    { ancora: "I-1", original: 'He said: "All is Mind."\nSecond line: yes', traducao: "" },
    { ancora: "nota-1", original: "A note #1 — with: colon", traducao: "Uma nota" },
  ],
};

describe("arquivo de capítulo", () => {
  it("vai e volta pelo YAML sem perder nada (aspas, dois-pontos, quebras)", () => {
    const { data } = matter(capituloParaMd(cap));
    expect(data).toEqual(cap);
  });
  it("aplica traduções por âncora e recusa âncora desconhecida", () => {
    const novo = aplicarTraducao(cap, { "I-1": "Ele disse: “Tudo é Mente.”" });
    expect(novo.secoes[0]!.traducao).toBe("Ele disse: “Tudo é Mente.”");
    expect(novo.secoes[1]!.traducao).toBe("Uma nota");
    expect(() => aplicarTraducao(cap, { "Z-9": "x" })).toThrow(/Z-9/);
  });
});
