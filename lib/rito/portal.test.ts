import { expect, it } from "vitest";
import { ABRE, PRONTO, quadroDaIda, quadroDaVolta, VOLTA } from "./portal";

const [raio, tudo] = [120, 700];
it("na ida o cartão some antes de o anel se abrir, e o anel espera girando enquanto o céu não chega", () => {
  expect(quadroDaIda(0, null, raio, tudo)).toMatchObject({ desfeito: 0, presenca: 0, janela: 0 });
  expect(quadroDaIda(PRONTO, null, raio, tudo).desfeito).toBe(1);
  for (const t of [PRONTO, 10, 30]) expect(quadroDaIda(t, null, raio, tudo)).toMatchObject({ aberto: 0, anel: raio, janela: raio });
});
it("aberto, o céu toma a tela inteira; na volta ele se recolhe até sumir, com o cartão formado", () => {
  expect(quadroDaIda(12 + ABRE, 12, raio, tudo)).toMatchObject({ aberto: 1, janela: tudo });
  expect(quadroDaVolta(0, raio, tudo)).toMatchObject({ formado: 0, janela: tudo });
  expect(quadroDaVolta(VOLTA, raio, tudo)).toMatchObject({ formado: 1, janela: 0, presenca: 0 });
});
