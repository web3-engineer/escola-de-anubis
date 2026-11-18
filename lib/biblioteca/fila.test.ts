import { describe, expect, it } from "vitest";
import { proximaAncora, VELOCIDADES } from "./fila";

describe("fila da narração", () => {
  it("anda para o próximo parágrafo e para no fim", () => {
    expect(proximaAncora(["I-1", "I-2"], "I-1")).toBe("I-2");
    expect(proximaAncora(["I-1", "I-2"], "I-2")).toBeNull();
    expect(proximaAncora(["I-1", "I-2"], "x")).toBeNull();
  });
  it("velocidades da barra", () => expect(VELOCIDADES).toEqual([1, 1.25, 1.5]));
});
