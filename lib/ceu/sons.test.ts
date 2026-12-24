import { expect, it } from "vitest";
import { entre, sonsDaParada, sonsDoNascimento, TEMPO, type Som } from "./sons";

const tipos = (s: Som[]) => s.map((x) => x.tipo);
const ordem = (s: Som[]) => s.every((x, i) => !i || x.em >= s[i - 1]!.em);

it("a constelação do signo: a energia corre com a luz, cada estrela alcançada soa e o fim se fecha", () => {
  const s = sonsDaParada({ tipo: "sol", signos: ["leao"] }, 9, 0);
  expect(s[0]).toMatchObject({ tipo: "corrente", em: TEMPO.risca[0], dura: TEMPO.risca[1] });
  expect(s.at(-1)).toMatchObject({ tipo: "alinha", em: TEMPO.risca[0] + TEMPO.risca[1] });
  const notas = s.filter((x) => x.tipo === "estrela");
  expect(notas.length).toBeGreaterThan(4);
  expect(notas.every((x) => x.trecho !== undefined)).toBe(true);
  // Sobe de altura conforme a figura se completa.
  expect(notas.at(-1)!.nota).toBeGreaterThan(notas[0]!.nota!);
  expect(ordem(s)).toBe(true);
});
it("uma figura com muitas estrelas não vira metralhadora", () => {
  const notas = sonsDaParada({ tipo: "lua", signos: ["virgem"] }, 40, 0).filter((x) => x.tipo === "estrela");
  notas.forEach((x, i) => i && expect(x.em - notas[i - 1]!.em).toBeGreaterThanOrEqual(0.13));
});
it("no nodo, dois caminhos vêm um de cada lado e se encontram", () => {
  const s = sonsDaParada({ tipo: "nodo", signos: ["aries", "libra"] }, 8, 0);
  expect(s.filter((x) => x.tipo === "corrente").map((x) => x.lado)).toEqual(expect.arrayContaining([-1, 1]));
  expect(s.at(-1)).toMatchObject({ tipo: "alinha", em: TEMPO.encontra });
});
it("raio, capítulo e o Selo inteiro também soam, sempre em ordem e com um fecho", () => {
  for (const s of [sonsDaParada({ tipo: "raio", n: 3 }, 0, 0), sonsDaParada({ tipo: "capitulo", n: 7 }, 0, 0), sonsDaParada({ tipo: "capitulo", n: 1 }, 0, 0), sonsDaParada("selo", 0, 4)]) {
    expect(tipos(s)).toContain("alinha");
    expect(ordem(s)).toBe(true);
  }
  // No primeiro capítulo a luz não anda: não há energia correndo.
  expect(tipos(sonsDaParada({ tipo: "capitulo", n: 1 }, 0, 0))).toEqual(["alinha"]);
  // Uma nota quando cada marca surge e outra quando a linha chega nela.
  expect(sonsDaParada("selo", 0, 4).filter((x) => x.tipo === "estrela")).toHaveLength(8);
});
it("no céu do nascimento, a energia corre enquanto as constelações se desenham", () => {
  const s = sonsDoNascimento([0, 0.1, 0.2, 0.5]);
  expect(s[0]!.tipo).toBe("corrente");
  expect(s.at(-1)!.tipo).toBe("alinha");
  expect(ordem(s)).toBe(true);
});
it("cada som sai uma vez só, no quadro em que o seu instante passa", () => {
  const s = sonsDaParada("selo", 0, 4);
  let ouvidos = 0;
  for (let t = -1; t < 12; t += 0.07) ouvidos += entre(s, t, t + 0.07).length;
  expect(ouvidos).toBe(s.length);
});
