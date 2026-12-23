import { describe, expect, it } from "vitest";
import { longitudeEm } from "@/lib/astro/mapa";
import { alinhamentoDoDia, SETE_CEUS } from "./alinhamento";

describe("alinhamentoDoDia", () => {
  it("traz os sete astros onde estão ao meio-dia de São Paulo", () => {
    const a = alinhamentoDoDia(new Date("2026-12-23T11:00:00Z"));
    expect(a.astros.map((x) => x.corpo)).toEqual(SETE_CEUS);
    const sol = a.astros.find((x) => x.corpo === "sol")!;
    expect(sol.signo).toBe("capricornio");
    expect(sol.lon).toBeCloseTo(longitudeEm("sol", new Date("2026-12-23T15:00:00Z")), 6);
  });
  it("o mesmo céu vale do começo ao fim do dia em São Paulo", () => {
    expect(alinhamentoDoDia(new Date("2026-12-23T03:10:00Z"))).toEqual(alinhamentoDoDia(new Date("2026-12-24T02:50:00Z")));
    expect(alinhamentoDoDia(new Date("2026-12-24T03:10:00Z")).astros[0]!.lon).not.toBe(alinhamentoDoDia(new Date("2026-12-23T03:10:00Z")).astros[0]!.lon);
  });
  it("num ano inteiro, o encontro anunciado é sempre o mais exato e o texto nunca fica vazio", () => {
    const titulos = new Set<string>();
    for (let d = 0; d < 365; d++) {
      const a = alinhamentoDoDia(new Date(Date.UTC(2026, 11, 23 + d, 15)));
      for (const e of a.encontros) expect(e.orbe).toBeGreaterThanOrEqual(a.encontros[0]!.orbe);
      expect(a.frase).toMatch(/^[A-ZÀ-Ú].*\.$/);
      expect(a.titulo + a.frase).not.toContain("undefined");
      titulos.add(a.titulo);
    }
    expect(titulos.size).toBeGreaterThan(40);
  });
});
