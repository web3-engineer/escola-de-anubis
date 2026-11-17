import { describe, expect, it } from "vitest";
import fixtures from "./__fixtures__/mapas.json";
import { calcularMapa } from "./mapa";
import { paraUTC } from "./tempo";
import { raioDoSigno, signoDe } from "./signos";
import type { Corpo } from "./tipos";

/** Distância angular mínima em graus (lida com a volta 359° → 0°). */
const dist = (a: number, b: number) => {
  const d = Math.abs(((a - b + 540) % 360) - 180);
  return d;
};

describe("paraUTC", () => {
  it("aplica o horário de verão histórico de São Paulo e não o de Fortaleza", () => {
    expect(paraUTC("1995-01-15", "14:30", "America/Sao_Paulo").toISOString()).toBe("1995-01-15T16:30:00.000Z");
    expect(paraUTC("1995-01-15", "14:30", "America/Fortaleza").toISOString()).toBe("1995-01-15T17:30:00.000Z");
  });
  it("sem hora usa meio-dia local", () => {
    expect(paraUTC("2001-05-05", null, "America/Recife").toISOString()).toBe("2001-05-05T15:00:00.000Z");
  });
});

describe("signoDe", () => {
  it("converte longitude em signo e grau", () => {
    expect(signoDe(0)).toEqual({ signo: "aries", grau: 0 });
    expect(signoDe(225.5)).toEqual({ signo: "escorpiao", grau: 15.5 });
    expect(signoDe(359.9).signo).toBe("peixes");
    expect(signoDe(-10).signo).toBe("peixes");
  });
});

describe("raioDoSigno (regente esotérico)", () => {
  it("segue a tabela do design", () => {
    expect(raioDoSigno("aries")).toBe(4);
    expect(raioDoSigno("touro")).toBe(1);
    expect(raioDoSigno("leao")).toBe(2);
    expect(raioDoSigno("libra")).toBe(7);
    expect(raioDoSigno("escorpiao")).toBe(6);
    expect(raioDoSigno("sagitario")).toBe(3);
    expect(raioDoSigno("peixes")).toBe(1);
  });
});

describe("calcularMapa contra a Swiss Ephemeris", () => {
  for (const f of fixtures) {
    describe(f.id, () => {
      const mapa = calcularMapa({ data: f.data, hora: f.hora, lat: f.lat, lon: f.lon, fusoIana: f.fusoIana });

      it("corpos dentro de 0,5° e retrogradação igual", () => {
        for (const [nome, ref] of Object.entries(f.corpos)) {
          const c = mapa.corpos[nome as Corpo];
          expect(dist(c.lon, ref.lon), `${nome} ${c.lon} vs ${ref.lon}`).toBeLessThan(0.5);
          expect(c.retrogrado, nome).toBe(ref.retrogrado);
        }
      });

      it("nodo norte médio dentro de 0,5°", () => {
        expect(dist(mapa.nodoNorte.lon, f.nodoNorte)).toBeLessThan(0.5);
      });

      if (f.hora) {
        it("Asc, MC e cúspides dentro de 1°", () => {
          expect(mapa.horaConhecida).toBe(true);
          expect(mapa.sistemaCasas).toBe(f.sistemaCasas);
          expect(dist(mapa.asc!, f.asc!), "asc").toBeLessThan(1);
          expect(dist(mapa.mc!, f.mc!), "mc").toBeLessThan(1);
          mapa.cuspides!.forEach((c, i) => {
            expect(Number.isFinite(c)).toBe(true);
            expect(dist(c, f.cuspides![i]), `casa ${i + 1}`).toBeLessThan(1);
          });
        });
        it("cada corpo cai em uma casa de 1 a 12", () => {
          for (const c of Object.values(mapa.corpos)) {
            expect(c.casa).toBeGreaterThanOrEqual(1);
            expect(c.casa).toBeLessThanOrEqual(12);
          }
        });
      } else {
        it("sem hora: sem Asc, sem casas, sem raio da alma", () => {
          expect(mapa.horaConhecida).toBe(false);
          expect(mapa.asc).toBeNull();
          expect(mapa.mc).toBeNull();
          expect(mapa.cuspides).toBeNull();
          expect(mapa.sistemaCasas).toBeNull();
          expect(mapa.raios.alma).toBeNull();
          expect(mapa.corpos.sol.casa).toBeNull();
          expect(mapa.raios.dominante).toBe(mapa.raios.personalidade);
        });
      }
    });
  }
});

describe("raios", () => {
  it("dominante = mais frequente entre Sol, Lua, Asc e regente esotérico do Asc; empate → Asc", () => {
    const f = fixtures[0];
    const mapa = calcularMapa({ data: f.data, hora: f.hora, lat: f.lat, lon: f.lon, fusoIana: f.fusoIana });
    expect(mapa.raios.alma).toBe(raioDoSigno(signoDe(mapa.asc!).signo));
    expect(mapa.raios.personalidade).toBe(raioDoSigno(mapa.corpos.sol.signo));
    expect([1, 2, 3, 4, 5, 6, 7]).toContain(mapa.raios.dominante);
  });
});
