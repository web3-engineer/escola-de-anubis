import { describe, expect, it } from "vitest";
import { parteIluminada } from "./desenhoLua";

describe("parteIluminada (vista do hemisfério sul)", () => {
  it("Lua nova não tem parte acesa; Lua cheia é o disco inteiro", () => {
    expect(parteIluminada(0, 50)).toBeNull();
    expect(parteIluminada(359.9, 50)).toBeNull();
    expect(parteIluminada(180, 50)).toBe("cheia");
  });

  it("a crescente acende pela esquerda e a minguante pela direita", () => {
    // Semicírculo externo de cima (50,0) para baixo (50,100): pela esquerda o arco gira no sentido anti-horário (0), pela direita no horário (1).
    expect(parteIluminada(45, 50)).toMatch(/^M50 0A50 50 0 0 0 50 100/);
    expect(parteIluminada(300, 50)).toMatch(/^M50 0A50 50 0 0 1 50 100/);
  });

  it("no quarto exato a borda é uma reta; perto da cheia ela invade o lado escuro", () => {
    expect(parteIluminada(90, 50)).toBe("M50 0A50 50 0 0 0 50 100A0 50 0 0 0 50 0Z");
    // Crescente fina: a borda curva para dentro do lado aceso. Gibosa: para o lado escuro.
    expect(parteIluminada(30, 50)).toContain("A43.3 50 0 0 1 50 0Z");
    expect(parteIluminada(150, 50)).toContain("A43.3 50 0 0 0 50 0Z");
  });
});
