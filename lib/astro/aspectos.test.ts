import { describe, expect, it } from "vitest";
import { aspectoNatal, aspectosNatais } from "./aspectos";
import { calcularMapa } from "./mapa";

describe("aspectos natais", () => {
  it("reconhece aspectos e orbe na passagem de 360°", () => {
    expect(aspectoNatal(359, 1)).toEqual({ aspecto: "conjunção", orbe: 2 });
    expect(aspectoNatal(0, 62)).toEqual({ aspecto: "sextil", orbe: 2 });
    expect(aspectoNatal(10, 100)).toEqual({ aspecto: "quadratura", orbe: 0 });
    expect(aspectoNatal(0, 120)).toEqual({ aspecto: "trígono", orbe: 0 });
    expect(aspectoNatal(10, 190)).toEqual({ aspecto: "oposição", orbe: 0 });
    expect(aspectoNatal(0, 50)).toBeNull();
  });
  it("gera pares únicos e omite aspectos se a hora é desconhecida", () => {
    const entrada = { data: "1990-07-14", hora: "08:15", lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" };
    const aspectos = aspectosNatais(calcularMapa(entrada));
    expect(aspectos.length).toBeGreaterThan(0);
    expect(new Set(aspectos.map((a) => `${a.corpoA}-${a.corpoB}`)).size).toBe(aspectos.length);
    expect(aspectosNatais(calcularMapa({ ...entrada, hora: null }))).toEqual([]);
  });
});
