import { describe, expect, it } from "vitest";
import { picoAudivel } from "./analise";

describe("picoAudivel", () => {
  it("encontra a frequência mais forte na faixa audível escolhida", () => {
    const dados = new Float32Array(2048).fill(-100);
    dados[80] = -20;
    dados[5] = -2;
    expect(picoAudivel(dados, 48000, 4096)).toEqual({ hz: 938, intensidade: -20 });
  });
  it("ignora silêncio e dados inválidos", () => {
    expect(picoAudivel(new Float32Array(2048).fill(-100), 48000, 4096)).toBeNull();
    expect(picoAudivel(new Float32Array(2048).fill(NaN), 48000, 4096)).toBeNull();
  });
});
