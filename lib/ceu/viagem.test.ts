import { expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { SIGNOS } from "@/lib/astro/tipos";
import { aplicar, escalar, mirar, projetar } from "./projecao";
import { roteiroDoSelo } from "./roteiroDoSelo";
import { enquadrar, lugarNoAnel, tracosDe } from "./viagem";

it("a constelação de cada signo cabe inteira na parte de cima da tela, no celular e no computador", () => {
  for (const [w, h] of [[360, 640], [375, 812], [1280, 800]] as const)
    for (const signo of SIGNOS) {
      const q = enquadrar({ tipo: "sol", signos: [signo] }, w, h);
      const m = mirar(q.frente, q.cima);
      for (const v of tracosDe(signo).flatMap(({ a, b }) => [a, b])) {
        const [x, y] = projetar(aplicar(m, v))!;
        expect(Math.abs((x / q.my) * (h / w)), `${signo} ${w}`).toBeLessThan(1.02);
        expect(y / q.my, `${signo} ${w}`).toBeLessThan(1.02);
        expect(y / q.my, `${signo} ${w}`).toBeGreaterThan(-0.2);
      }
    }
});
it("no anel do Selo, a marca de um signo cai junto da constelação dele", () => {
  SIGNOS.forEach((signo, i) => {
    const meio = lugarNoAnel(i * 30 + 15);
    expect(Math.max(...tracosDe(signo).map(({ a }) => escalar(a, meio)))).toBeGreaterThan(0.95);
  });
});
it("o roteiro segue as partes reveladas, com a fase da Lua daquele dia", () => {
  const mapa = calcularMapa({ data: "1990-03-11", hora: null, lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
  const r = roteiroDoSelo(mapa, [{ chave: "sol", signos: ["peixes"] }, { chave: "raio" }, { chave: "capitulo" }], 3);
  expect(r.paradas).toEqual([{ tipo: "sol", signos: ["peixes"] }, { tipo: "raio", n: mapa.raios.dominante }, { tipo: "capitulo", n: 3 }]);
  expect(Math.abs(r.luaAoSol - 180)).toBeLessThan(12); // cheia em 11/03/1990
  expect(r.marcas.map((m) => m.glifo)).toEqual(["☉", "☽", "☊"]);
});
