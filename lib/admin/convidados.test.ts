import { expect, it } from "vitest";
import { convidadoPor } from "./convidados";

it("liga quem usou o convite ao codinome de quem convidou", () => {
  const mapa = convidadoPor([
    { usado_por: "p1", criador: { codinome: "lince" } },
    { usado_por: "p2", criador: { codinome: "corvo" } },
    { usado_por: null, criador: { codinome: "lince" } },
    { usado_por: "p3", criador: null },
    { usado_por: "p4", criador: { codinome: null } },
  ]);
  expect([...mapa.entries()]).toEqual([
    ["p1", "lince"],
    ["p2", "corvo"],
  ]);
});
