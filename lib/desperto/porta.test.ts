import { expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import type { Mapa } from "@/lib/astro/tipos";
import { luaDoNascimento, portaDoCeu } from "./porta";

const comLua = (sol: number, lua: number) => ({ corpos: { sol: { lon: sol }, lua: { lon: lua } } }) as Mapa;
const nascer = (data: string, hora: string | null = "12:00") => calcularMapa({ data, hora, lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" });

it("a volta da Lua abre as sete portas, da nova à que se recolhe", () => {
  expect([0, 52, 103, 155, 206, 258, 309].map((g) => portaDoCeu(comLua(0, g)))).toEqual([1, 2, 3, 4, 5, 6, 7]);
  expect(portaDoCeu(comLua(0, 359.999))).toBe(7);
  expect(portaDoCeu(comLua(350, 10))).toBe(1); // a conta passa pelo zero do zodíaco
  expect(portaDoCeu(comLua(10, 350))).toBe(7);
});
it("confere com luas conhecidas: nova em 26/02/1990, cheia em 11/03/1990", () => {
  expect(luaDoNascimento(nascer("1990-02-25"))).toBe("nova");
  expect(luaDoNascimento(nascer("1990-03-04"))).toBe("crescente");
  expect(luaDoNascimento(nascer("1990-03-11"))).toBe("cheia");
  expect(luaDoNascimento(nascer("1990-03-19"))).toBe("minguante");
});
it("sem a hora também se sabe a porta, e em um ano de nascimentos todas aparecem por igual", () => {
  const vezes = [0, 0, 0, 0, 0, 0, 0];
  for (let d = 0; d < 354; d++) vezes[portaDoCeu(nascer(new Date(Date.UTC(1990, 0, 1 + d)).toISOString().slice(0, 10), null)) - 1]!++;
  for (const v of vezes) expect(v).toBeGreaterThan(42);
});
