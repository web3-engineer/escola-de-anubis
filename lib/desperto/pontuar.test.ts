import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { PERGUNTAS_PADRAO, type Pergunta } from "./perguntas";
import { capitulosPossiveis, pontuarCapitulo } from "./pontuar";

const mapaNeutro = calcularMapa({ data: "1990-04-10", hora: null, lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" }); // Sol em Áries
const mapaEscorpiao = calcularMapa({ data: "1990-11-10", hora: null, lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" }); // Sol em Escorpião
const pontuar = (r: number[], m = mapaNeutro) => pontuarCapitulo(r, m, PERGUNTAS_PADRAO);

describe("pontuarCapitulo", () => {
  it("quem responde sempre a opção do Chamado cai no capítulo 1", () => {
    expect(pontuar([0, 0, 0])).toBe(1);
  });
  it("cada capítulo é alcançado por respostas coerentes com ele", () => {
    expect([pontuar([1, 0, 1]), pontuar([3, 3, 1]), pontuar([2, 3, 2]), pontuar([3, 1, 2]), pontuar([0, 2, 2]), pontuar([0, 3, 3])]).toEqual([1, 3, 4, 5, 6, 7]);
  });
  it("Sol em Escorpião puxa para a Travessia quando as respostas empatam", () => {
    expect(pontuar([], mapaEscorpiao)).toBe(3);
  });
  it("sem respostas e sem peso do mapa, começa pelo Chamado (empate → menor capítulo)", () => {
    expect(pontuar([])).toBe(1);
  });
  it("ignora respostas fora do intervalo", () => {
    expect(pontuar([9, -1, 2.5])).toBe(1);
  });
  it("usa as perguntas recebidas, não as de fábrica", () => {
    const so7: Pergunta[] = [{ texto: "?", opcoes: [{ texto: "a", capitulos: [7] }, { texto: "b", capitulos: [2] }] }];
    expect(pontuarCapitulo([0], mapaNeutro, so7)).toBe(7);
  });
});

describe("capitulosPossiveis", () => {
  it("as três de fábrica alcançam os sete capítulos", () => {
    expect(capitulosPossiveis(PERGUNTAS_PADRAO)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it("mostra o capítulo que uma edição deixou impossível", () => {
    const sem56 = structuredClone(PERGUNTAS_PADRAO);
    sem56[2]!.opcoes[2]!.capitulos = [5];
    expect(capitulosPossiveis(sem56)).toEqual([1, 2, 3, 4, 5, 7]);
  });
  it("dá conta do máximo de perguntas sem travar", () => {
    const sete = Array.from({ length: 7 }, (_, k) => ({ texto: `p${k}`, opcoes: Array.from({ length: 4 }, (_, i) => ({ texto: `o${i}`, capitulos: [((k + i) % 7) + 1, ((k + i * 2 + 3) % 7) + 1].filter((c, j, a) => a.indexOf(c) === j) })) }));
    const t = performance.now();
    expect(capitulosPossiveis(sete).length).toBeGreaterThan(3);
    expect(performance.now() - t).toBeLessThan(1000);
  });
});
