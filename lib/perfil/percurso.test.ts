import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { linhasDoPercurso } from "./percurso";

const entrada = { data: "1990-07-14", hora: "08:15", lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" };
const base = { mapa: null, capitulo: 3, completo: false, pesagem: null };

describe("o percurso no perfil", () => {
  it("diz o céu, a porta e a última pesagem", () => {
    const p = linhasDoPercurso({ ...base, mapa: calcularMapa(entrada), pesagem: { dia: "2026-12-05", pesos: 1 } });
    expect(p.selo).toMatch(/^Sol em Câncer, Lua em \p{L}+, Ascendente em \p{L}+$/u);
    expect(p.caminho).toBe("Porta 3 de 7, A Travessia");
    expect(p.balanca).toBe("Pesou uma declaração, em 05/12.");
  });
  it("sem hora, não inventa o ascendente", () => {
    expect(linhasDoPercurso({ ...base, mapa: calcularMapa({ ...entrada, hora: null }) }).selo).not.toContain("Ascendente");
  });
  it("quem ainda não pesou e quem já terminou têm a própria frase", () => {
    const p = linhasDoPercurso({ ...base, capitulo: 7, completo: true });
    expect(p).toEqual({ selo: "O seu mapa ainda não foi desenhado.", caminho: "As sete portas, atravessadas.", balanca: "O seu coração ainda não foi pesado." });
  });
});
