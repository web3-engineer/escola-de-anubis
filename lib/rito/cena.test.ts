import { expect, it } from "vitest";
import { acender, DURACAO_ABERTURA, MARCO, PONTAS, quadroDaAbertura, repouso, roda } from "./cena";
import { GLIFOS } from "./glifos";

it("a abertura começa vazia, enche a tela e termina igual à roda dos cartões, sem chuva", () => {
  expect(quadroDaAbertura(0, 1200, 900)).toMatchObject({ chuva: 0, traco: 0, alfa: 1, escala: 1, fim: false });
  expect(quadroDaAbertura(4, 1200, 900)).toMatchObject({ chuva: 1, traco: 1, alfa: 1, escala: 1, fim: false });
  const fim = quadroDaAbertura(DURACAO_ABERTURA, 375, 812);
  expect(fim).toMatchObject({ chuva: 0, traco: 1, fim: true });
  expect(fim.alfa).toBeCloseTo(repouso(375, 812).alfa);
  expect(fim.escala).toBeCloseTo(repouso(375, 812).escala);
});
it("as pontas acesas nunca passam de sete nem recuam ao longo do rito", () => {
  acender(99);
  expect(roda.acesas).toBe(PONTAS);
  acender(-1);
  expect(roda.acesas).toBe(0);
  const m = Object.values(MARCO);
  expect([...m].sort((a, b) => a - b)).toEqual(m);
});
it("todo hieróglifo é um traçado fechado e cabe na sua célula", () => {
  expect(GLIFOS.length).toBeGreaterThan(15);
  for (const g of GLIFOS) {
    expect(g.d, g.nome).toMatch(/^M[-\d MLQCZ]+Z$/);
    expect(Math.max(...g.d.match(/-?\d+/g)!.map((n) => Math.abs(Number(n)))), g.nome).toBeLessThanOrEqual(60);
  }
});
it("no celular a roda descansa maior, para aparecer em volta do cartão", () => {
  expect(repouso(375, 812).escala * 0.4 * 375).toBeGreaterThan(280);
  expect(repouso(1440, 900).escala).toBe(1.45);
});
