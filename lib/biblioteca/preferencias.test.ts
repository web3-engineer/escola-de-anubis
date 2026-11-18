// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { gravarNivelLetra, gravarProgresso, lerNivelLetra, lerProgresso, TAMANHOS_LETRA } from "./preferencias";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("preferências do leitor", () => {
  it("tamanho padrão é o do meio (20 px)", () => {
    expect(lerNivelLetra()).toBe(2);
    expect(TAMANHOS_LETRA[2]).toBe(20);
  });
  it("guarda o tamanho escolhido", () => {
    gravarNivelLetra(4);
    expect(lerNivelLetra()).toBe(4);
  });
  it("valor estranho no aparelho volta ao padrão", () => {
    localStorage.setItem("anubis:letra", "9");
    expect(lerNivelLetra()).toBe(2);
  });
  it("guarda e lê onde a pessoa parou", () => {
    gravarProgresso("liber-al", { cap: 2, ancora: "II-3" });
    expect(lerProgresso("liber-al")).toEqual({ cap: 2, ancora: "II-3" });
    expect(lerProgresso("outra")).toBeNull();
  });
  it("sem localStorage (aba anônima/bloqueio) não quebra", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("bloqueado"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("bloqueado"); });
    expect(lerNivelLetra()).toBe(2);
    expect(lerProgresso("x")).toBeNull();
    expect(() => gravarNivelLetra(3)).not.toThrow();
    expect(() => gravarProgresso("x", { cap: 1, ancora: "I-1" })).not.toThrow();
  });
});
