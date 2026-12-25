import { expect, it } from "vitest";
import { relevo } from "./relevo";

/** Um retângulo cheio de `l` × `a` no meio de uma folga de `f` dos lados e em cima; embaixo ele encosta na borda. */
const bloco = (l: number, a: number, f: number) => {
  const [w, h] = [l + 2 * f, a + f];
  const alfa = new Uint8Array(w * h);
  for (let y = f; y < h; y++) for (let x = f; x < f + l; x++) alfa[y * w + x] = 255;
  return { alfa, w, h, em: (z: Float32Array, x: number, y: number) => z[y * w + x]! };
};

it("o meio é mais fundo que a beira, e fora do produto não há volume", () => {
  const b = bloco(20, 60, 4);
  const { z } = relevo(b.alfa, b.w, b.h);
  expect(b.em(z, 14, 40)).toBeGreaterThan(b.em(z, 6, 40));
  expect(b.em(z, 6, 40)).toBeGreaterThan(b.em(z, 4, 40));
  expect(b.em(z, 1, 40)).toBe(0);
});

it("os dois lados têm o mesmo volume", () => {
  const b = bloco(21, 50, 3);
  const { z } = relevo(b.alfa, b.w, b.h);
  for (let x = 0; x < b.w; x++) expect(b.em(z, x, 30)).toBeCloseTo(b.em(z, b.w - 1 - x, 30), 4);
});

it("a base é reta: o produto fica de pé, não flutua como um balão", () => {
  const b = bloco(20, 60, 4);
  const { z } = relevo(b.alfa, b.w, b.h);
  expect(b.em(z, 14, b.h - 1)).toBeGreaterThan(0.85 * b.em(z, 14, 40));
});

it("diz onde o produto toca o chão", () => {
  // Um cetro: cabeça larga, haste fina.
  const [w, h] = [40, 100];
  const alfa = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < 50 || (x >= 16 && x < 24)) alfa[y * w + x] = 255;
  const { pe } = relevo(alfa, w, h);
  expect(pe[0]).toBeCloseTo(0.4, 2);
  expect(pe[1]).toBeCloseTo(0.6, 2);
});

it("silhueta vazia não quebra", () => {
  const { z, pe } = relevo(new Uint8Array(100), 10, 10);
  expect(z.every((v) => v === 0)).toBe(true);
  expect(pe).toEqual([0, 1]);
});

it("o ponto mais fundo tem volume como os vizinhos, em qualquer silhueta", () => {
  // Um losango: a maior distância não é um número redondo.
  for (const r of [17, 23, 30, 41]) {
    const w = 2 * r + 5;
    const alfa = new Uint8Array(w * w);
    for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (Math.abs(x - r - 2) + Math.abs(y - r - 2) <= r) alfa[y * w + x] = 255;
    expect(relevo(alfa, w, w).z.every(Number.isFinite)).toBe(true);
  }
});

it("base arredondada não ganha degrau: o volume desce liso até o chão", () => {
  // Um frasco fotografado um pouco de cima: o pé é um arco, e só o meio dele encosta na borda.
  const [w, h] = [60, 120];
  const alfa = new Uint8Array(w * h);
  for (let x = 5; x < 55; x++) {
    const fim = h - 1 - Math.round(8 * (1 - Math.sqrt(1 - ((x - 29.5) / 25) ** 2)));
    for (let y = 5; y <= fim; y++) alfa[y * w + x] = 255;
  }
  const { z } = relevo(alfa, w, h);
  for (let x = 12; x < 47; x++) {
    let y = h - 1;
    while (alfa[y * w + x] === 0) y--;
    expect(z[y * w + x]!).toBeGreaterThan(0.8 * z[70 * w + x]!);
  }
});

it("a parte fina é fina também em profundidade: a haste não fica mais funda que larga", () => {
  const [w, h] = [80, 200];
  const alfa = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < 100 || (x >= 33 && x < 47)) alfa[y * w + x] = 255;
  const { z } = relevo(alfa, w, h);
  expect(z[180 * w + 40]!).toBeLessThanOrEqual(7);
  expect(z[180 * w + 40]!).toBeGreaterThan(4);
  expect(z[50 * w + 40]!).toBeGreaterThan(17);
});

it("a parede começa dentro do produto, onde a foto tem cor: girando, não abre vão", () => {
  const b = bloco(30, 60, 4);
  const { z } = relevo(b.alfa, b.w, b.h);
  for (const x of [4, 33]) expect(b.em(z, x, 40)).toBe(0);
  expect(b.em(z, 8, 40)).toBeGreaterThan(2);
});

it("peça larga logo acima da haste não engrossa o pé dela", () => {
  const [w, h] = [80, 200];
  const alfa = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < 176 || (x >= 33 && x < 47)) alfa[y * w + x] = 255;
  expect(relevo(alfa, w, h).z[195 * w + 40]!).toBeLessThanOrEqual(8);
});
