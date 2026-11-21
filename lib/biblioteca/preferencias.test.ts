// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { gravarNivelLetra, gravarProgresso, gravarUltimoVerbete, lerNivelLetra, lerProgresso, lerUltimoVerbete, listarProgressos, TAMANHOS_LETRA } from "./preferencias";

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

  it("lista progressos do mais recente ao mais antigo; antigo sem data vai ao fim", () => {
    localStorage.setItem("anubis:progresso:velho", JSON.stringify({ cap: 1, ancora: "I-1" }));
    vi.spyOn(Date, "now").mockReturnValue(1000);
    gravarProgresso("kybalion", { cap: 3, ancora: "III-2" });
    vi.spyOn(Date, "now").mockReturnValue(2000);
    gravarProgresso("liber-al", { cap: 1, ancora: "I-40" });
    expect(listarProgressos()).toEqual([
      { obra: "liber-al", cap: 1, ancora: "I-40", em: 2000 },
      { obra: "kybalion", cap: 3, ancora: "III-2", em: 1000 },
      { obra: "velho", cap: 1, ancora: "I-1", em: 0 },
    ]);
  });
  it("lerProgresso mantém o formato antigo mesmo com a data gravada", () => {
    gravarProgresso("liber-al", { cap: 2, ancora: "II-3" });
    expect(lerProgresso("liber-al")).toEqual({ cap: 2, ancora: "II-3" });
  });
  it("guarda o último verbete aberto", () => {
    expect(lerUltimoVerbete()).toBeNull();
    vi.spyOn(Date, "now").mockReturnValue(5);
    gravarUltimoVerbete("golden-dawn");
    expect(lerUltimoVerbete()).toEqual({ slug: "golden-dawn", em: 5 });
  });
  it("chave corrompida ou de outro app não quebra a lista", () => {
    localStorage.setItem("anubis:progresso:x", "{oops");
    localStorage.setItem("outra:coisa", "1");
    localStorage.setItem("anubis:ultimo-verbete", "{oops");
    expect(listarProgressos()).toEqual([]);
    expect(lerUltimoVerbete()).toBeNull();
  });
});

