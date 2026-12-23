import { expect, it } from "vitest";
import { DURACAO_CEU, PARADA, quadroDoCeu } from "./roteiro";

it("o céu gira, para exatamente no momento do nascimento e só então as constelações se desenham", () => {
  expect(quadroDoCeu(0)).toMatchObject({ luz: 0, linhas: 0, corpos: 0, fim: false });
  expect(quadroDoCeu(1).giro).toBeGreaterThan(0.5);
  expect(quadroDoCeu(1).rastro).toBeGreaterThan(0.1);
  expect(quadroDoCeu(PARADA)).toMatchObject({ giro: 0, rastro: 0, luz: 1 });
  expect(quadroDoCeu(PARADA - 0.5).linhas).toBe(0);
  expect(quadroDoCeu(DURACAO_CEU - 1)).toMatchObject({ giro: 0, linhas: 1, corpos: 1, fim: false });
  expect(quadroDoCeu(DURACAO_CEU).fim).toBe(true);
});
