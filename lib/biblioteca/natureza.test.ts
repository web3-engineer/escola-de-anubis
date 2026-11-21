import { describe, expect, it } from "vitest";
import { ehNatureza, NATUREZAS, rotuloNatureza } from "./natureza";

describe("natureza do conteúdo", () => {
  it("cinco naturezas na ordem, com rótulo e definição", () => {
    expect(NATUREZAS.map((n) => n.slug)).toEqual(["historico", "filosofico", "tradicional", "simbolico", "pratico"]);
    expect(rotuloNatureza("filosofico")).toBe("FILOSÓFICO");
    expect(rotuloNatureza("pratico")).toBe("PRÁTICO");
    for (const n of NATUREZAS) expect(n.definicao.length, n.slug).toBeGreaterThan(10);
  });
  it("reconhece só as cinco", () => {
    expect(ehNatureza("simbolico")).toBe(true);
    expect(ehNatureza("magico")).toBe(false);
    expect(ehNatureza("")).toBe(false);
  });
});
