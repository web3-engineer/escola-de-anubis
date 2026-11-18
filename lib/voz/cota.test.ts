import { describe, expect, it } from "vitest";
import { escolherDespejo, limitesVoz, mesAtual } from "./cota";

const MB = 1024 * 1024;

describe("cotas da voz", () => {
  it("padrões do plano grátis", () => {
    expect(limitesVoz({})).toEqual({ tetoBytes: 700 * MB, alvoBytes: 600 * MB, trafegoBytes: 4500 * MB, porMinuto: 20, porDia: 600, totalPorMinuto: 120 });
  });
  it("env sobrescreve", () => expect(limitesVoz({ VOZ_TETO_MB: "100", VOZ_POR_MINUTO: "5" })).toMatchObject({ tetoBytes: 100 * MB, porMinuto: 5 }));
  it("abaixo do teto não apaga nada", () => {
    expect(escolherDespejo([{ chave: "a", bytes: 100 * MB, ultimo_uso: "2026-11-01" }], 700 * MB, 600 * MB)).toEqual([]);
  });
  it("acima do teto apaga os menos ouvidos até o alvo", () => {
    const itens = Array.from({ length: 8 }, (_, i) => ({ chave: `k${i}`, bytes: 100 * MB, ultimo_uso: `2026-11-0${i + 1}` })).reverse();
    expect(escolherDespejo(itens, 700 * MB, 600 * MB)).toEqual(["k0", "k1"]);
  });
  it("com total informado (lista parcial dos mais antigos) usa o total", () => {
    const itens = [1, 2, 3].map((i) => ({ chave: `k${i}`, bytes: 100 * MB, ultimo_uso: `2026-11-0${i}` }));
    expect(escolherDespejo(itens, 700 * MB, 600 * MB, 800 * MB)).toEqual(["k1", "k2"]);
  });
  it("mês em UTC", () => expect(mesAtual(new Date("2026-11-30T23:59:00Z"))).toBe("2026-11"));
});
