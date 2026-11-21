import { describe, expect, it } from "vitest";
import { normalizar } from "@/lib/biblioteca/buscar";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { fraseDoDia, listarFrases, type Frase } from "./frases";

const F: Frase[] = ["a", "b", "c"].map((texto) => ({ texto, autor: "x", obra: "o", link: "/l" }));
const limpo = (s: string) => normalizar(s).replace(/\s+/g, " ").trim();

describe("fraseDoDia", () => {
  it("mesma frase o dia todo em São Paulo", () => {
    // 00:30 e 23:00 de 21/11 em São Paulo
    expect(fraseDoDia(new Date("2026-11-21T03:30:00Z"), F)).toEqual(fraseDoDia(new Date("2026-11-22T02:00:00Z"), F));
  });
  it("dias seguidos trazem frases diferentes", () => {
    expect(fraseDoDia(new Date("2026-11-21T15:00:00Z"), F)).not.toEqual(fraseDoDia(new Date("2026-11-22T15:00:00Z"), F));
  });
});

describe("frases do Pergaminho (conteúdo real)", () => {
  const frases = listarFrases();

  it("tem ao menos 60 frases completas e curtas", () => {
    expect(frases.length).toBeGreaterThanOrEqual(60);
    for (const f of frases) {
      expect(f.texto && f.autor && f.obra && f.link, JSON.stringify(f)).toBeTruthy();
      expect(f.texto.length, f.texto).toBeLessThanOrEqual(280);
    }
  });

  it("toda frase existe literalmente no trecho apontado, e o autor é o da obra", () => {
    for (const f of frases) {
      const m = f.link.match(/^\/biblioteca\/textos\/([a-z0-9-]+)\/(\d+)#(.+)$/);
      expect(m, f.link).not.toBeNull();
      const t = lerTexto(m![1]!)!;
      expect(t, f.link).not.toBeNull();
      const secao = t.capitulos[Number(m![2]) - 1]?.secoes.find((s) => s.ancora === m![3]);
      expect(secao, f.link).toBeDefined();
      expect(t.autor.startsWith(f.autor), `${f.link}: ${f.autor}`).toBe(true);
      for (const pedaco of f.texto.split("…").map(limpo).filter(Boolean)) expect(limpo(secao!.traducao), f.link).toContain(pedaco);
    }
  });

  it("variedade: ao menos 6 obras e nenhuma passa de 15 frases", () => {
    const porObra = new Map<string, number>();
    for (const f of frases) {
      const obra = f.link.split("/")[3]!;
      porObra.set(obra, (porObra.get(obra) ?? 0) + 1);
    }
    expect(porObra.size).toBeGreaterThanOrEqual(6);
    for (const [obra, n] of porObra) expect(n, obra).toBeLessThanOrEqual(15);
  });
});
