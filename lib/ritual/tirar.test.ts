import { describe, expect, it } from "vitest";
import { cartasRestantes, TIRAGENS_POR_DIA } from "./limite";
import { montarChamada, RitualErro } from "./tirar";

const agora = new Date("2026-11-19T02:59:00Z");

describe("montarChamada", () => {
  it("usa o dia local do fuso e embute o céu", () => {
    const c = montarChamada({ agora, fuso: "America/Sao_Paulo", entropia: "abc", mapa: null });
    expect(c).toMatchObject({ p_dia: "2026-11-18", p_fuso: "America/Sao_Paulo", p_entropia: "abc" });
    expect(c.p_ceu.transito).toBeNull();
    expect(c.p_ceu.lua.signo).toBeTruthy();
  });

  it("23:59 e 00:01 locais dão dias distintos", () => {
    const a = montarChamada({ agora: new Date("2026-11-19T02:59:00Z"), fuso: "America/Sao_Paulo", entropia: "x", mapa: null });
    const b = montarChamada({ agora: new Date("2026-11-19T03:01:00Z"), fuso: "America/Sao_Paulo", entropia: "x", mapa: null });
    expect([a.p_dia, b.p_dia]).toEqual(["2026-11-18", "2026-11-19"]);
  });

  it("recusa fuso inválido", () => {
    expect(() => montarChamada({ agora, fuso: "Marte/Fobos", entropia: "x", mapa: null })).toThrowError(RitualErro);
    try {
      montarChamada({ agora, fuso: "Marte/Fobos", entropia: "x", mapa: null });
    } catch (e) {
      expect((e as RitualErro).codigo).toBe("fuso_invalido");
    }
  });

  it("recusa entropia vazia ou só espaços", () => {
    for (const entropia of ["", "   "]) {
      expect(() => montarChamada({ agora, fuso: "America/Sao_Paulo", entropia, mapa: null })).toThrowError(RitualErro);
    }
  });

  it("corta entropia enorme em 256 caracteres", () => {
    expect(montarChamada({ agora, fuso: "America/Sao_Paulo", entropia: "a".repeat(5000), mapa: null }).p_entropia).toHaveLength(256);
  });
});

describe("cartasRestantes", () => {
  it("são 12 por dia, e nunca fica negativo", () => {
    expect(TIRAGENS_POR_DIA).toBe(12);
    expect([0, 1, 11, 12, 13].map(cartasRestantes)).toEqual([12, 11, 1, 0, 0]);
  });
});
