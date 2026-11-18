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
});
