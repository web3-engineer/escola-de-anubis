import { expect, it } from "vitest";
import { limparInteresses, MAX_INTERESSES, INTERESSES, mostrarInteresses } from "./interesses";
import { haQuanto } from "./tempo";

it("interesse inventado, repetido ou além do limite não entra", () => {
  expect(limparInteresses(["tarot", "tarot", "toString", "xyz", "sonhos"])).toEqual(["tarot", "sonhos"]);
  expect(limparInteresses(Object.keys(INTERESSES))).toHaveLength(MAX_INTERESSES);
});

it("todo interesse cabe na regra do banco", () => {
  for (const id of Object.keys(INTERESSES)) expect(id).toMatch(/^[a-z0-9-]{1,30}$/);
});

it("os interesses em comum aparecem primeiro", () => {
  expect(mostrarInteresses(["tarot", "sonhos"], ["sonhos"]).map((i) => [i.nome, i.comum])).toEqual([["Sonhos", true], ["Tarot", false]]);
});

it("diz há quanto tempo, e a data depois de uma semana", () => {
  const agora = new Date("2026-12-24T12:00:00Z");
  expect(["2026-12-24T11:59:40Z", "2026-12-24T11:15:00Z", "2026-12-24T03:00:00Z", "2026-12-22T11:00:00Z", "2026-12-01T12:00:00Z"].map((d) => haQuanto(d, agora))).toEqual(["agora", "45 min", "9 h", "2 d", "1 de dez."]);
});
