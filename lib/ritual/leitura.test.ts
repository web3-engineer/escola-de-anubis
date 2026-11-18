import { describe, expect, it } from "vitest";
import type { DicionarioCeu } from "@/lib/conteudo/tarot";
import { frasesDoCeu, montarLeitura, perguntaDoRitual, tiragemParaContexto, tituloDaCarta } from "./leitura";

// Dicionário mínimo, só com as chaves usadas nos testes.
const dic = {
  luas: { touro: "Firmeza." },
  fases: { cheia: "Lua cheia" },
  corpos: { marte: "Marte" },
  aspectos: { quadratura: { verbo: "tensiona", tema: "Há atrito útil." } },
  alvos: { sol: "o seu Sol" },
} as unknown as DicionarioCeu;

describe("frasesDoCeu", () => {
  it("monta a frase da Lua e a do trânsito", () => {
    const f = frasesDoCeu({ lua: { signo: "touro", fase: "cheia" }, transito: { corpo: "marte", aspecto: "quadratura", alvo: "sol", orbe: 1 } }, dic);
    expect(f.lua).toBe("Lua cheia em Touro. Firmeza.");
    expect(f.transito).toBe("Hoje Marte tensiona o seu Sol. Há atrito útil.");
  });

  it("sem trânsito, a frase do trânsito é null", () => {
    expect(frasesDoCeu({ lua: { signo: "touro", fase: "cheia" }, transito: null }, dic).transito).toBeNull();
  });
});

describe("montarLeitura", () => {
  it("traz a carta, a inversão e as frases do dia", () => {
    const l = montarLeitura({ carta: 16, invertida: true, ceu: { lua: { signo: "touro", fase: "cheia" }, transito: null } });
    expect(l.carta.titulo).toBe("A Torre");
    expect(l.invertida).toBe(true);
    expect(l.frases.lua).toContain("Touro");
    expect(l.frases.transito).toBeNull();
  });

  it("carta fora do baralho é um erro claro", () => {
    expect(() => montarLeitura({ carta: 40, invertida: false, ceu: { lua: { signo: "touro", fase: "cheia" }, transito: null } })).toThrow(/carta/i);
  });
});

describe("tiragemParaContexto", () => {
  it("vira título (com 'invertida') e as frases do céu em um texto só", () => {
    const c = tiragemParaContexto({ carta: 16, invertida: true, ceu: { lua: { signo: "touro", fase: "cheia" }, transito: null } });
    expect(c.titulo).toBe("A Torre, invertida");
    expect(c.ceu).toContain("Touro");
  });
});

describe("títulos e pergunta", () => {
  it("tituloDaCarta marca a carta invertida", () => {
    expect(tituloDaCarta("A Torre", false)).toBe("A Torre");
    expect(tituloDaCarta("A Torre", true)).toBe("A Torre, invertida");
  });

  it("perguntaDoRitual cita a carta e não leva dado do mapa", () => {
    const p = perguntaDoRitual("A Torre", true);
    expect(p).toContain("A Torre");
    expect(p).toContain("invertida");
    expect(p).not.toMatch(/\d/);
  });
});
