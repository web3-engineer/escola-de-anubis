import { describe, expect, it } from "vitest";
import { ceuDoMapa, figura, type NomeFigura } from "./figuras";

const NOMES: NomeFigura[] = ["octograma", "metatron", "flor"];

describe("figuras", () => {
  it.each(NOMES)("%s tem traços e a versão simples tem menos", (nome) => {
    const cheia = figura(nome);
    const simples = figura(nome, true);
    expect(cheia.tamanho).toBe(400);
    expect(simples.tracos.length).toBeGreaterThan(0);
    expect(simples.tracos.length).toBeLessThan(cheia.tracos.length);
  });

  it.each(NOMES)("%s é determinística", (nome) => {
    expect(figura(nome)).toEqual(figura(nome));
  });

  it.each(NOMES)("%s não tem número com mais de 2 casas nem -0", (nome) => {
    for (const d of [...figura(nome).tracos, ...figura(nome, true).tracos]) {
      expect(d).not.toMatch(/\d\.\d{3}/);
      expect(d).not.toMatch(/-0(?![.\d])/);
      expect(d).toMatch(/^M/);
    }
  });

  it("quantidades: octograma 40/16, metatron 13 círculos + 78 linhas, flor 19×6 arcos + 12", () => {
    expect(figura("octograma").tracos).toHaveLength(40);
    expect(figura("octograma", true).tracos).toHaveLength(16);
    expect(figura("metatron").tracos).toHaveLength(13 + 78);
    expect(figura("metatron", true).tracos).toHaveLength(13 + 12 + 12);
    expect(figura("flor").tracos).toHaveLength(19 * 6 + 12);
    expect(figura("flor", true).tracos).toHaveLength(7 * 6 + 6);
  });

  it("todos os traços cabem no quadro de 400", () => {
    for (const nome of NOMES)
      for (const d of figura(nome).tracos) {
        const numeros = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
        for (const n of numeros) {
          expect(n).toBeGreaterThanOrEqual(0);
          expect(n).toBeLessThanOrEqual(400);
        }
      }
  });
});

describe("ceuDoMapa", () => {
  const base = { sol: 15, lua: 200, asc: 95, nodo: 310, raio: 5 };
  const porFase = (c: Parameters<typeof ceuDoMapa>[0]) =>
    ceuDoMapa(c).fases.reduce<Record<number, number>>((acc, f) => ({ ...acc, [f]: (acc[f] ?? 0) + 1 }), {});

  it("roda de 36 traços, dois por ponto e, no fim, polígono de 4 lados e estrela do raio", () => {
    expect(porFase(base)).toEqual({ 0: 36, 1: 2, 2: 2, 3: 2, 4: 2, 5: 4 + 5 });
  });

  it("sem Ascendente: nada na fase 3 e polígono de 3 lados", () => {
    expect(porFase({ ...base, asc: null })).toEqual({ 0: 36, 1: 2, 2: 2, 4: 2, 5: 3 + 5 });
  });

  it.each([
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 5],
    [6, 6],
    [7, 7],
  ])("raio %i desenha %i traços na estrela", (raio, traços) => {
    expect(porFase({ ...base, raio })[5]).toBe(4 + traços);
  });

  it("números arredondados e dentro do quadro", () => {
    for (const d of ceuDoMapa(base).tracos) {
      expect(d).not.toMatch(/\d\.\d{3}/);
      for (const n of d.match(/-?\d+(\.\d+)?/g)!.map(Number)) {
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThanOrEqual(400);
      }
    }
  });
});
