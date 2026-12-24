import { expect, it } from "vitest";
import { escolherProxima } from "./tocador";
import type { Faixa } from "./tipos";

const f = (id: number) => ({ id }) as Faixa;

it("toca a mais nova que ainda não tocou", () => {
  expect(escolherProxima([f(5), f(4), f(3)], [])?.id).toBe(5);
  expect(escolherProxima([f(6), f(5), f(4)], [5])?.id).toBe(6);
  expect(escolherProxima([f(5), f(4), f(3)], [5])?.id).toBe(4);
});
it("depois de todas, volta à que tocou há mais tempo; sem lista, para", () => {
  expect(escolherProxima([f(5), f(4), f(3)], [4, 3, 5])?.id).toBe(4);
  expect(escolherProxima([], [1])).toBeNull();
});
