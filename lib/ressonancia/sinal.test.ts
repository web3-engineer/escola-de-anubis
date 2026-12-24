import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { acharModos, desenharEspectro, espectroDe, lerMiniSeed, semLinhas } from "./sinal";

const real = readFileSync(new URL("./__fixtures__/bph11.ms", import.meta.url));

it("lê o miniSEED da estação: cada bloco termina na amostra que ele mesmo diz ser a última", () => {
  let quantas = 0;
  for (let p = 0; p < real.length; ) {
    let tamanho = 512;
    for (let b = real.readUInt16BE(p + 46); b; b = real.readUInt16BE(p + b + 2)) if (real.readUInt16BE(p + b) === 1000) tamanho = 2 ** real[p + b + 6]!;
    const bloco = real.subarray(p, p + tamanho);
    const amostras = Object.values(lerMiniSeed(bloco))[0]!;
    const dados = bloco.readUInt16BE(44);
    expect(amostras).toHaveLength(bloco.readUInt16BE(30));
    expect(amostras[0]).toBe(bloco.readInt32BE(dados + 4));
    expect(amostras.at(-1)).toBe(bloco.readInt32BE(dados + 8));
    quantas++;
    p += tamanho;
  }
  expect(quantas).toBe(3);
});

it("recusa um arquivo cortado no meio", () => {
  expect(() => lerMiniSeed(real.subarray(0, 300))).toThrow("cortado");
});

/** Um dia inventado: cinco morros largos sobre um chão que desce, com ruído. */
const morros = [7.8, 14.2, 20.4, 26.6, 33];
const df = 200 / 2048;
const inventado = (linhas: number[] = [], quais = morros) =>
  Array.from({ length: 1024 }, (_, k) => {
    const f = k * df;
    const chao = 100 / (1 + f / 8);
    const v = chao * (1 + quais.reduce((s, m) => s + 1.1 * Math.exp(-(((f - m) / 1.2) ** 2)), 0)) * (1 + 0.08 * Math.sin(k * 12.9898) * Math.sin(k * 78.233));
    return v + (linhas.some((l) => Math.abs(l - f) < 0.1) ? chao * 40 : 0);
  });

it("acha as cinco batidas", () => {
  const modos = acharModos(semLinhas(inventado(), df), df);
  morros.forEach((m, i) => expect(Math.abs(modos[i]!.f - m)).toBeLessThan(0.35));
  expect(Math.max(...modos.map((m) => m!.a))).toBe(1);
});

it("as linhas finas das máquinas não mudam as batidas", () => {
  const modos = acharModos(semLinhas(inventado([19.6, 21.4, 23.8, 31]), df), df);
  morros.forEach((m, i) => expect(Math.abs(modos[i]!.f - m)).toBeLessThan(0.5));
});

it("diz que não achou quando a batida não está lá", () => {
  const modos = acharModos(semLinhas(inventado([], [7.8, 14.2]), df), df);
  expect(modos[0]).not.toBeNull();
  expect(modos[4]).toBeNull();
});

it("o espectro de um tom puro tem o pico no lugar dele", () => {
  const { p, df: passo } = espectroDe(Array.from({ length: 200 * 220 }, (_, i) => 1000 * Math.sin((2 * Math.PI * 14 * i) / 200)), 200);
  expect(p.indexOf(Math.max(...p)) * passo).toBeCloseTo(14, 0);
});

it("o desenho vai de 0 a 255, um valor a cada quarto de hertz", () => {
  const d = desenharEspectro(semLinhas(inventado(), df), df);
  expect([d.length, Math.min(...d), Math.max(...d)]).toEqual([128, 0, 255]);
});
