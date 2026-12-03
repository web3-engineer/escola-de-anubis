import { describe, expect, it } from "vitest";
import { baralhoReabreEm, mensagemDeIntervalo, montarChamada, RitualErro } from "./tirar";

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

describe("mensagemDeIntervalo", () => {
  const agora = new Date("2026-11-19T12:00:00Z"); // 09:00 em São Paulo

  it("reabre ainda hoje: diz a hora", () => {
    expect(mensagemDeIntervalo("2026-11-19T20:00:00Z", agora, "America/Sao_Paulo")).toBe("O baralho reabre hoje às 17:00.");
  });

  it("reabre no dia seguinte: diz amanhã", () => {
    expect(mensagemDeIntervalo("2026-11-20T12:00:00Z", agora, "America/Sao_Paulo")).toBe("O baralho reabre amanhã às 09:00.");
  });

  it("sem a hora de reabertura, não inventa uma", () => {
    expect(mensagemDeIntervalo(undefined, agora, "America/Sao_Paulo")).toBe("O baralho está descansando: o próximo ritual abre em breve.");
    expect(mensagemDeIntervalo("lixo", agora, "America/Sao_Paulo")).toBe("O baralho está descansando: o próximo ritual abre em breve.");
  });
});

describe("baralhoReabreEm", () => {
  const agora = new Date("2026-12-03T12:00:00Z");
  it("devolve quando o baralho reabre se a última tiragem tem menos de 18 horas", () => {
    expect(baralhoReabreEm("2026-12-02T22:35:00Z", agora)).toBe("2026-12-03T16:35:00.000Z");
  });
  it("devolve null quando já passou o intervalo, sem tiragem ou com data ilegível", () => {
    expect(baralhoReabreEm("2026-12-02T17:00:00Z", agora)).toBeNull();
    expect(baralhoReabreEm(undefined, agora)).toBeNull();
    expect(baralhoReabreEm("ontem", agora)).toBeNull();
  });
});
