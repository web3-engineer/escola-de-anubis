import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { acharModos, desenharEspectro, espectroDe, lerHora, lerMiniSeed, semLinhas } from "./sinal";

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

/** Escreve miniSEED 2 com Steim 1 só de diferenças inteiras: blocos de 4096 bytes, como os da estação. */
function escrever(canal: string, inicio: number, x: number[], taxa: number): Buffer {
  const POR = 15 * 60;
  const blocos: Buffer[] = [];
  for (let a = 0; a < x.length; a += POR) {
    const parte = x.slice(a, a + POR);
    const b = Buffer.alloc(4096);
    const t = new Date(inicio + (a / taxa) * 1000);
    b.write("000001D ", 0, "latin1");
    b.write(canal, 15, "latin1");
    b.writeUInt16BE(t.getUTCFullYear(), 20);
    b.writeUInt16BE(Math.floor((+t - Date.UTC(t.getUTCFullYear(), 0, 0)) / 86400_000), 22);
    b.set([t.getUTCHours(), t.getUTCMinutes(), t.getUTCSeconds()], 24);
    b.writeUInt16BE(t.getUTCMilliseconds() * 10, 28);
    b.writeUInt16BE(parte.length, 30);
    b.writeUInt16BE(64, 44);
    b.writeUInt16BE(48, 46);
    b.writeUInt16BE(1000, 48);
    b.set([10, 1, 12], 52);
    const saltos = parte.map((v, i) => (i ? v - parte[i - 1]! : 0));
    for (let q = 0, n = 0; q < 63 && n < saltos.length; q++) {
      const o = 64 + q * 64;
      let mapa = 0;
      for (let i = q ? 1 : 3; i < 16 && n < saltos.length; i++, n++) {
        mapa |= 3 << (30 - 2 * i);
        b.writeInt32BE(saltos[n]!, o + 4 * i);
      }
      b.writeUInt32BE(mapa >>> 0, o);
      if (!q) b.writeInt32BE(parte[0]!, o + 4);
    }
    blocos.push(b);
  }
  return Buffer.concat(blocos);
}

it("põe cada cinco minutos na sua coluna e deixa vazia a que a estação não mandou", () => {
  const inicio = new Date("2025-12-24T21:00:00Z");
  const MIN = 60 * 200;
  // Do minuto 0 ao 5 soa 8 Hz; do 10 ao 15, 20 Hz; no meio, silêncio da estação.
  const trecho = (hz: number) => {
    // Ruído que passa por um sino de 2 Hz de largura: um morro, como os da Terra, e não uma linha de máquina.
    const r = Math.exp((-Math.PI * 2) / 200);
    let [x1, x2, acaso] = [0, 0, 7];
    return Array.from({ length: 5 * MIN }, () => {
      acaso = (acaso * 48271) % 2147483647;
      [x1, x2] = [2 * r * Math.cos((2 * Math.PI * hz) / 200) * x1 - r * r * x2 + (acaso / 2147483647 - 0.5) * 1000, x1];
      return Math.round(x1);
    });
  };
  const h = lerHora(Buffer.concat([escrever("HFN", +inicio, trecho(8), 200), escrever("HFN", +inicio + 600_000, trecho(20), 200)]), 200, inicio);
  expect(h.colunas.map((c) => c !== null)).toEqual([true, false, true, ...Array(9).fill(false)]);
  const pico = (c: number[]) => 4 + (c.indexOf(Math.max(...c)) + 0.5) * 0.25;
  expect(Math.abs(pico(h.colunas[0]!) - 8)).toBeLessThan(1);
  expect(Math.abs(pico(h.colunas[2]!) - 20)).toBeLessThan(1);
});
