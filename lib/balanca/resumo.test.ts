import { describe, expect, it } from "vitest";
import type { Pesagem, Resposta } from "./acoes";
import { pesos, resumoPorDeclaracao } from "./resumo";

const r = (n: number, peso: "leve" | "pesa"): Resposta => ({ n, peso, linha: null });
const p = (id: string, respostas: Resposta[]): Pesagem => ({ id, dia: "2026-12-01", ciclo_pos: 0, respostas, leitura: null, leituras_no_dia: 0 });

describe("resumoPorDeclaracao", () => {
  it("conta vezes e pesou por n, ordenado por n", () => {
    const res = resumoPorDeclaracao([
      p("a", [r(3, "pesa"), r(1, "leve"), r(2, "pesa")]),
      p("b", [r(1, "pesa"), r(2, "leve"), r(3, "pesa")]),
    ]);
    expect(res).toEqual([
      { n: 1, vezes: 2, pesou: 1 },
      { n: 2, vezes: 2, pesou: 1 },
      { n: 3, vezes: 2, pesou: 2 },
    ]);
  });
  it("sem pesagens, lista vazia", () => {
    expect(resumoPorDeclaracao([])).toEqual([]);
  });
});

describe("pesos", () => {
  it("conta quantas pesam", () => {
    expect(pesos([r(1, "pesa"), r(2, "leve"), r(3, "pesa")])).toBe(2);
    expect(pesos([r(1, "leve"), r(2, "leve"), r(3, "leve")])).toBe(0);
  });
});
