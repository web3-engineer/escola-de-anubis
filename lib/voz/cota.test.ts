import { describe, expect, it } from "vitest";
import { escolherDespejo, limitesVoz } from "./cota";

const MB = 1024 * 1024;

describe("cotas da voz", () => {
  it("padrões e ajuste pelo ambiente", () => {
    expect(limitesVoz({})).toEqual({ tetoBytes: 6000 * MB, alvoBytes: 5500 * MB, porMinuto: 20, porDia: 600 });
    expect(limitesVoz({ VOZ_TETO_MB: "100", VOZ_POR_MINUTO: "5" })).toMatchObject({ tetoBytes: 100 * MB, porMinuto: 5 });
  });
  it("abaixo do teto não apaga; acima, saem os esquecidos até o alvo", () => {
    const itens = [3, 1, 2, 4].map((i) => ({ chave: `k${i}`, bytes: 100, em: i }));
    expect(escolherDespejo(itens, 400, 300)).toEqual([]);
    expect(escolherDespejo(itens, 399, 200)).toEqual(["k1", "k2"]);
  });
});
