import { describe, expect, it } from "vitest";
import { pcmParaMp3 } from "./mp3";

describe("pcmParaMp3", () => {
  it("1 s de silêncio a 24 kHz vira MP3 com sincronia de frame", () => {
    const b = pcmParaMp3([new Int16Array(24000)], 24000);
    expect(b.length).toBeGreaterThan(0);
    expect(b[0]).toBe(0xff);
    expect(b[1]! & 0xe0).toBe(0xe0);
  });
  it("junta pedaços num MP3 só, maior que um pedaço", () => {
    const um = pcmParaMp3([new Int16Array(24000)], 24000).length;
    const dois = pcmParaMp3([new Int16Array(24000), new Int16Array(24000)], 24000).length;
    expect(dois).toBeGreaterThan(um);
  });
  it("estéreo: o mesmo tempo de som, com os dois lados", () => {
    // Cabeçalho do quadro MP3: os dois bits altos do 4º byte são 11 só em mono.
    expect(pcmParaMp3([new Int16Array(48000 * 2)], 48000, 128, 2)[3]! >> 6).not.toBe(3);
    expect(pcmParaMp3([new Int16Array(48000)], 48000, 64)[3]! >> 6).toBe(3);
    const quadros = (b: Uint8Array, kbps: number) => b.length / ((144 * kbps * 1000) / 48000);
    expect(quadros(pcmParaMp3([new Int16Array(48000 * 2)], 48000, 128, 2), 128)).toBeCloseTo(quadros(pcmParaMp3([new Int16Array(48000)], 48000, 64), 64), 0);
  });
});
