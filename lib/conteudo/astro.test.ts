import { describe, expect, it } from "vitest";
import { aspectosFortes, PESSOAIS } from "@/lib/astro/aspectos";
import { calcularMapa } from "@/lib/astro/mapa";
import { CORPOS, SIGNOS } from "@/lib/astro/tipos";
import { lerAspecto, lerPlaneta } from "./astro";

describe("leituras dos planetas pessoais", () => {
  it.each(["mercurio", "venus", "marte"] as const)("%s tem texto próprio nos doze signos", (c) => {
    const textos = SIGNOS.map((s) => lerPlaneta(c, s)?.texto ?? "");
    expect(new Set(textos).size).toBe(12);
    for (const t of textos) {
      expect(t.length).toBeGreaterThan(80);
      expect(t).not.toContain("##");
    }
    expect(lerPlaneta(c, "aries")).toMatchObject({ tema: expect.stringMatching(/^Como você/), retrogrado: expect.stringMatching(/retrógrad/) });
  });
});

describe("leituras dos aspectos", () => {
  // O Sol nunca se afasta de Mercúrio nem de Vênus o bastante para outro aspecto; Mercúrio e Vênus chegam no máximo ao sextil.
  const soConjuncao = ["sol-mercurio", "sol-venus"];
  const pares = CORPOS.flatMap((corpoA, i) => CORPOS.slice(i + 1).map((corpoB) => ({ corpoA, corpoB }))).filter((p) => PESSOAIS.includes(p.corpoA));

  it("todo par com um planeta pessoal tem leitura, e tensão não se lê como facilidade", () => {
    expect(pares).toHaveLength(35);
    for (const p of pares) {
      const id = `${p.corpoA}-${p.corpoB}`;
      const uniao = lerAspecto({ ...p, aspecto: "conjunção" });
      expect(uniao, id).toBeTruthy();
      expect(uniao, id).not.toMatch(/\*\*|##/);
      if (soConjuncao.includes(id)) continue;
      const flui = lerAspecto({ ...p, aspecto: "sextil" });
      expect(flui, id).not.toBe(uniao);
      if (id === "mercurio-venus") continue;
      const tensa = lerAspecto({ ...p, aspecto: "quadratura" });
      expect(tensa, id).toMatch(/O trabalho é/);
      expect(tensa, id).not.toBe(flui);
    }
  });

  it("mostra no máximo três, do mais exato ao menos, e nenhum só entre planetas lentos", () => {
    for (let i = 0; i < 40; i++) {
      const data = new Date(Date.UTC(1970, 5, 1 + i * 311)).toISOString().slice(0, 10);
      const f = aspectosFortes(calcularMapa({ data, hora: "10:20", lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" }));
      expect(f.length).toBeLessThanOrEqual(3);
      expect(f.map((a) => a.orbe)).toEqual([...f.map((a) => a.orbe)].sort((x, y) => x - y));
      for (const a of f) {
        expect(PESSOAIS).toContain(a.corpoA);
        expect(lerAspecto(a)).toBeTruthy();
      }
    }
  });
});
