import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { PERGUNTAS } from "./perguntas";
import { pontuarCapitulo } from "./pontuar";

const mapaNeutro = calcularMapa({ data: "1990-04-10", hora: null, lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" }); // Sol em Áries
const mapaEscorpiao = calcularMapa({ data: "1990-11-10", hora: null, lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" }); // Sol em Escorpião

describe("PERGUNTAS", () => {
  it("são 7, cada uma com 4 opções que apontam para capítulos de 1 a 7", () => {
    expect(PERGUNTAS).toHaveLength(7);
    for (const p of PERGUNTAS) {
      expect(p.opcoes).toHaveLength(4);
      for (const o of p.opcoes) for (const c of o.capitulos) {
        expect(c).toBeGreaterThanOrEqual(1);
        expect(c).toBeLessThanOrEqual(7);
      }
    }
  });
});

describe("pontuarCapitulo", () => {
  it("quem responde sempre a opção do Chamado cai no capítulo 1", () => {
    const respostas = PERGUNTAS.map((p) => p.opcoes.findIndex((o) => o.capitulos.includes(1)));
    expect(respostas.every((r) => r >= 0)).toBe(true);
    expect(pontuarCapitulo(respostas, mapaNeutro)).toBe(1);
  });
  it("Sol em Escorpião puxa para a Travessia quando as respostas empatam", () => {
    expect(pontuarCapitulo([], mapaEscorpiao)).toBe(3);
  });
  it("sem respostas e sem peso do mapa, começa pelo Chamado (empate → menor capítulo)", () => {
    expect(pontuarCapitulo([], mapaNeutro)).toBe(1);
  });
  it("ignora respostas fora do intervalo", () => {
    expect(pontuarCapitulo([9, -1, 2.5], mapaNeutro)).toBe(1);
  });
});
