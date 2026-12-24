import { expect, it } from "vitest";
import { ACENDE, letra, ondaViva, passo, vontade } from "./fisica";

const rodar = (l: ReturnType<typeof letra>[], ondas: Parameters<typeof passo>[1], de: number, ate: number) => {
  let mexe = true, maior = 0;
  for (let t = de; t < ate; t += 1 / 60) {
    mexe = passo(l, ondas.filter((o) => ondaViva(o, t)), null, t, 1 / 60);
    maior = Math.max(maior, ...l.map((a) => Math.hypot(a.dx, a.dy)));
  }
  return { mexe, maior };
};

it("a onda balança a letra quando passa e a letra volta ao lugar", () => {
  const l = [letra("a", 100, 0, 10), letra("b", 250, 0, 10)];
  const onda = { x: 0, y: 0, t: 0, forca: 1 };
  passo(l, [onda], null, 0.01, 1 / 60);
  expect(l[1]!.dx).toBe(0); // a onda ainda não chegou
  const { mexe, maior } = rodar(l, [onda], 0, 5);
  expect(maior).toBeGreaterThan(4);
  expect(maior).toBeLessThan(60);
  expect(mexe).toBe(false);
});
it("o dedo afasta as letras de perto e deixa as de longe", () => {
  const l = [letra("a", 10, 0, 0), letra("b", 400, 0, 0)];
  for (let i = 0; i < 20; i++) passo(l, [], { x: 0, y: 0, vx: 0, vy: 0, forca: 1 }, i / 60, 1 / 60);
  expect(l[0]!.dx).toBeGreaterThan(5);
  expect(l[1]!.dx).toBe(0);
});
it("rolar a página não acende; tocar várias vezes ou passear de lado acende", () => {
  let v = 0;
  for (let i = 0; i < 6; i++) v = vontade.resta(v + vontade.arrasto(0, 600), 1.5) ; // seis rolagens normais
  expect(v).toBeLessThan(ACENDE);
  v = 0;
  for (let i = 0; i < 6; i++) v = vontade.resta(v, 0.25) + vontade.toque;
  expect(v).toBeGreaterThan(ACENDE);
  v = 0;
  for (let i = 0; i < 40; i++) v = vontade.resta(v, 1 / 60) + vontade.arrasto(8, 1);
  expect(v).toBeGreaterThan(ACENDE);
});
