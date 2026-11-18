import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { luaDoDia } from "@/lib/astro/luaDoDia";
import { paraUTC } from "@/lib/astro/tempo";
import { aspectoEntre, calcularCeu } from "./ceu";

const natal = calcularMapa({ data: "1990-01-01", hora: "10:00", lat: -4.3, lon: -38.9, fusoIana: "America/Fortaleza" });

describe("aspectoEntre", () => {
  it("reconhece os cinco aspectos dentro do orbe", () => {
    expect(aspectoEntre(10, 12)?.aspecto).toBe("conjuncao");
    expect(aspectoEntre(10, 190.5)?.aspecto).toBe("oposicao");
    expect(aspectoEntre(0, 91)?.aspecto).toBe("quadratura");
    expect(aspectoEntre(0, 119)?.aspecto).toBe("trigono");
    expect(aspectoEntre(0, 61)?.aspecto).toBe("sextil");
  });

  it("devolve null fora do orbe", () => {
    expect(aspectoEntre(0, 40)).toBeNull();
    expect(aspectoEntre(0, 65)).toBeNull(); // sextil exige no máximo 2°
  });

  it("dá a volta no círculo", () => {
    expect(aspectoEntre(359, 1)).toMatchObject({ aspecto: "conjuncao" });
    expect(aspectoEntre(359, 1)!.orbe).toBeCloseTo(2, 5);
  });
});

describe("calcularCeu", () => {
  it("no instante do nascimento, Sol sobre Sol é o trânsito mais exato", () => {
    // 10:00 em Fortaleza, em jan/1990, tinha horário de verão (UTC-2): o instante vem do mesmo conversor do mapa.
    const c = calcularCeu(paraUTC("1990-01-01", "10:00", "America/Fortaleza"), natal);
    expect(c.transito).toMatchObject({ corpo: "sol", alvo: "sol", aspecto: "conjuncao" });
    expect(c.transito!.orbe).toBeLessThan(0.01);
  });

  it("sem mapa só há a Lua do dia", () => {
    const d = new Date("2026-11-18T12:00:00Z");
    const lua = luaDoDia(d);
    const c = calcularCeu(d, null);
    expect(c.transito).toBeNull();
    expect(c.lua).toEqual({ signo: lua.signo, fase: lua.fase });
  });

  it("sem hora de nascimento nunca aponta o Ascendente", () => {
    const semHora = calcularMapa({ data: "1990-01-01", hora: null, lat: -4.3, lon: -38.9, fusoIana: "America/Fortaleza" });
    for (let d = 0; d < 60; d++) {
      expect(calcularCeu(new Date(Date.UTC(2026, 10, 1 + d, 12)), semHora).transito?.alvo).not.toBe("asc");
    }
  });

  it("com hora, o Ascendente pode ser alvo em algum dia do ano", () => {
    const alvos = new Set<string>();
    for (let d = 0; d < 365; d++) {
      const t = calcularCeu(new Date(Date.UTC(2026, 0, 1 + d, 12)), natal).transito;
      if (t) alvos.add(t.alvo);
    }
    expect(alvos.has("asc")).toBe(true);
  });
});
