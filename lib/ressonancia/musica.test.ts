import { expect, it } from "vitest";
import { agitacao, compor, ESCALAS } from "./musica";
import { regiaoDe, regiaoPrincipal } from "./raios";
import { TAXA_SOM, tocar } from "./sintese";
import { DURA_FAIXA, type Modo, type Raio, type Raios } from "./tipos";

const modos: Modo[] = [{ f: 7.8, a: 1 }, { f: 14.2, a: 0.7 }, { f: 20.1, a: 0.5 }, { f: 26.5, a: 0.2 }, null];
const ceu = (pontos: Raio[], porMinuto = 900): Raios => ({ ate: "2026-12-24T22:00:00.000Z", seg: 20, porMinuto, pontos });
const brasil: Raio[] = Array.from({ length: 60 }, (_, i) => [-20 + (i % 9), -55 + (i % 11), (i % 10) / 10]);

it("o andamento e a nota de base são a batida medida, só mudada de oitava", () => {
  const p = compor(8, { modos, raios: ceu(brasil) });
  expect(p.bpm).toBe(58.5);
  expect(p.raiz).toBe(124.8);
  expect(p.parciais[1]![0]).toBeCloseTo(14.2 * 32);
});

it("a mesma leitura dá sempre a mesma música, e a seguinte é outra", () => {
  const a = compor(8, { modos, raios: ceu(brasil) });
  expect(compor(8, { modos, raios: ceu(brasil) })).toEqual(a);
  expect(compor(9, { modos, raios: ceu(brasil) }).titulo).not.toBe(a.titulo);
});

it("toda nota da harpa e da flauta está na escala, e nenhuma passa do fim", () => {
  for (let id = 0; id < 16; id++) {
    const p = compor(id, { modos, raios: ceu(brasil) });
    const raiz = 7.8 * 16;
    const cabe = ESCALAS.some((e) => p.notas.filter((n) => n.som === "harpa" || n.som === "ney").every((n) => {
      const r = n.hz / raiz;
      const oitava = r / 2 ** Math.floor(Math.log2(r) + 1e-9);
      return e.graus.some((g) => Math.abs(g - oitava) < 1e-6);
    }));
    expect(cabe).toBe(true);
    expect(Math.max(...p.notas.map((n) => n.t + n.dura))).toBeLessThanOrEqual(DURA_FAIXA);
  }
});

it("raio do norte soa mais agudo que o do sul, e o do leste vem da direita", () => {
  const media = (lat: number, lon: number) => {
    const n = compor(0, { modos, raios: ceu([[lat, lon, 0.5]]) }).notas.filter((x) => x.som === "harpa");
    return [n.reduce((s, x) => s + x.hz, 0) / n.length, n[0]!.lado];
  };
  const [norte, oeste] = media(40, -120);
  const [sul, leste] = media(-35, -30);
  expect(norte).toBeGreaterThan(sul!);
  expect(leste).toBeGreaterThan(0);
  expect(oeste).toBeLessThan(0);
});

it("mais raios, mais notas; sem raio nenhum ainda há música", () => {
  const notas = (n: number) => compor(0, { modos, raios: ceu(brasil, n) }).notas.filter((x) => x.som === "harpa").length;
  expect(notas(3000)).toBeGreaterThan(notas(100));
  expect([agitacao(0), agitacao(99999)]).toEqual([0, 1]);
  const p = compor(3, { modos: undefined, raios: null });
  expect(p.f1).toBe(7.83);
  expect(p.origem).toBe("Nascida das cinco batidas da Terra");
  expect(p.notas.length).toBeGreaterThan(300);
});

it("dá nome às regiões", () => {
  expect(regiaoDe([-19, -57, 1])).toBe("no Pantanal e no Cerrado");
  expect(regiaoDe([-22, -43, 1])).toBe("no Sudeste do Brasil");
  expect(regiaoDe([30, -150, 1])).toBe("no Pacífico");
  expect(regiaoPrincipal([[-4, -60, 1], [-3, -61, 1], [40, -90, 1]])).toBe("na Amazônia");
  expect(regiaoPrincipal([])).toBeNull();
});

it("o som sai limpo: sem estouro, sem buraco, começando e terminando em silêncio", () => {
  const p = compor(1, { modos, raios: ceu(brasil) });
  const x = tocar({ ...p, dura: 30, notas: p.notas.filter((n) => n.t < 24).map((n) => ({ ...n, dura: Math.min(n.dura, 30 - n.t) })) });
  expect(x).toHaveLength(30 * TAXA_SOM * 2);
  let pico = 0;
  for (const v of x) pico = Math.max(pico, Math.abs(v));
  expect(pico).toBeGreaterThan(0.15);
  expect(pico).toBeLessThan(0.86);
  expect(Number.isFinite(x.reduce((a, b) => a + b, 0))).toBe(true);
  expect(Math.abs(x[2]!)).toBeLessThan(0.001);
  expect(Math.abs(x.at(-1)!)).toBeLessThan(0.001);
}, 30_000);
