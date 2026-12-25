// @vitest-environment jsdom
import { expect, it } from "vitest";
import { ABAFADA, degrauDe, ganhoDe, GANHOS, gravarVolume, lerVolume, noDegrau } from "./volume";

it("a cada 25 o som dobra, e no zero ele some", () => {
  expect([100, 75, 50, 25].map(ganhoDe)).toEqual([1, 0.5, 0.25, 0.125]);
  expect(ganhoDe(0)).toBe(0);
});
it("no iPhone, cada degrau do regulador toca a cópia com o mesmo ganho", () => {
  for (const v of [100, 75, 50, 25]) expect(GANHOS[degrauDe(v, false)]).toBe(ganhoDe(v));
  for (const v of [100, 75, 50]) expect(GANHOS[degrauDe(v, true)]).toBe(ganhoDe(v) * ABAFADA);
  expect(degrauDe(25, true)).toBe(4);
  expect([noDegrau(88), noDegrau(-3), noDegrau(140), noDegrau(12)]).toEqual([100, 0, 100, 0]);
});
it("lembra o volume no aparelho e desconfia do que não é número", () => {
  gravarVolume(40);
  expect(lerVolume()).toBe(40);
  localStorage.setItem("anubis:volume-terra", "alto");
  expect(lerVolume()).toBe(100);
  localStorage.clear();
  expect(lerVolume()).toBe(100);
});
