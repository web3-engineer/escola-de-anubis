import { describe, expect, it } from "vitest";
import { chaveVoz } from "./chave";
import { dividirParaTts, textoParaFala } from "./texto";

describe("texto para fala", () => {
  it("só hieróglifo não vira fala", () => expect(textoParaFala("[hieróglifo]")).toBe(""));
  it("tira hieróglifo e marcas de nota", () => expect(textoParaFala("Ísis [hieróglifo] falou.[1]")).toBe("Ísis falou."));
  it("tira markdown e nota do tradutor", () => expect(textoParaFala("O *ka* e o **ba** [N. do T.: alma] seguem.")).toBe("O ka e o ba seguem."));
});

describe("dividirParaTts", () => {
  const frase = "Esta é uma frase de exemplo com cerca de cem caracteres para testar o corte do texto em partes. ";
  const longo = frase.repeat(100).trim();
  it("pedaços dentro do limite, cortados em fim de frase, sem perder texto", () => {
    const p = dividirParaTts(longo);
    expect(p.every((x) => x.length <= 3800)).toBe(true);
    expect(p.join(" ")).toBe(longo);
    for (const x of p.slice(0, -1)) expect(/[.!?]$/.test(x)).toBe(true);
  });
  it("frase única gigante é cortada em espaço", () => {
    const p = dividirParaTts("palavra ".repeat(1000).trim(), 3800);
    expect(p.every((x) => x.length <= 3800)).toBe(true);
    expect(p.join(" ")).toBe("palavra ".repeat(1000).trim());
  });
  it("texto curto é um pedaço só", () => expect(dividirParaTts("Olá.")).toEqual(["Olá."]));
});

describe("chaveVoz", () => {
  it("estável para o mesmo texto e muda quando o texto muda", () => {
    expect(chaveVoz("liber-al", "I-1", "a", "toth")).toBe(chaveVoz("liber-al", "I-1", "a", "toth"));
    expect(chaveVoz("liber-al", "I-1", "a", "toth")).not.toBe(chaveVoz("liber-al", "I-1", "b", "toth"));
    expect(chaveVoz("liber-al", "I-1", "a", "toth")).not.toBe(chaveVoz("liber-al", "I-1", "a", "isis"));
    expect(chaveVoz("liber-al", "I-1", "a", "toth")).toMatch(/^liber-al\/I-1-[0-9a-f]{12}\.mp3$/);
  });
});
