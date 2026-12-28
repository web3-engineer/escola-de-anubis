import { describe, expect, it } from "vitest";
import { proximaParada } from "./navegacao";

describe("navegação da página inicial", () => {
  it("vai à próxima seção quando ela cabe em uma tela", () => {
    expect(proximaParada(0, 800, 3000, [0, 500, 1100], 1)).toBe(500);
    expect(proximaParada(1100, 800, 3000, [0, 500, 1100], -1)).toBe(500);
  });
  it("divide conteúdo alto em trechos para não pular a leitura", () => {
    expect(proximaParada(0, 800, 4000, [0, 2500], 1)).toBe(704);
    expect(proximaParada(2500, 800, 4000, [0, 2500], -1)).toBe(1796);
  });
  it("não prende no começo nem no fim", () => {
    expect(proximaParada(0, 800, 3000, [0, 500], -1)).toBeNull();
    expect(proximaParada(3000, 800, 3000, [0, 500], 1)).toBeNull();
    expect(proximaParada(2900, 800, 3000, [0, 500], 1)).toBe(3000);
  });
  it("ignora pontos duplicados ou bem próximos da posição atual", () => {
    expect(proximaParada(500, 800, 3000, [495, 505, 900], 1)).toBe(900);
    expect(proximaParada(500, 800, 3000, [100, 495, 505], -1)).toBe(100);
  });
});
