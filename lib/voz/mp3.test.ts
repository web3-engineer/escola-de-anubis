import { describe, expect, it } from "vitest";
import { pcmParaMp3 } from "./mp3";

describe("pcmParaMp3", () => {
  it("1 s de silêncio a 24 kHz vira MP3 com sincronia de frame", async () => {
    const b = await pcmParaMp3([new Int16Array(24000)], 24000);
    expect(b.length).toBeGreaterThan(0);
    expect(b[0]).toBe(0xff);
    expect(b[1]! & 0xe0).toBe(0xe0);
  });
  it("junta pedaços num MP3 só, maior que um pedaço", async () => {
    const um = (await pcmParaMp3([new Int16Array(24000)], 24000)).length;
    const dois = (await pcmParaMp3([new Int16Array(24000), new Int16Array(24000)], 24000)).length;
    expect(dois).toBeGreaterThan(um);
  });
  it("estéreo: o mesmo tempo de som, com os dois lados", async () => {
    // Cabeçalho do quadro MP3: os dois bits altos do 4º byte são 11 só em mono.
    expect((await pcmParaMp3([new Int16Array(48000 * 2)], 48000, 128, 2))[3]! >> 6).not.toBe(3);
    expect((await pcmParaMp3([new Int16Array(48000)], 48000, 64))[3]! >> 6).toBe(3);
    const quadros = (b: Uint8Array, kbps: number) => b.length / ((144 * kbps * 1000) / 48000);
    expect(quadros(await pcmParaMp3([new Int16Array(48000 * 2)], 48000, 128, 2), 128)).toBeCloseTo(quadros(await pcmParaMp3([new Int16Array(48000)], 48000, 64), 64), 0);
  });
  it("não prende o site enquanto prepara um trecho longo", async () => {
    let vezes = 0;
    const relogio = setInterval(() => vezes++, 1);
    await pcmParaMp3([new Int16Array(48000 * 2 * 20)], 48000, 128, 2);
    clearInterval(relogio);
    expect(vezes).toBeGreaterThan(5);
  });
});
