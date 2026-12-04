import { describe, expect, it } from "vitest";
import { figura, type NomeFigura } from "./figuras";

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
