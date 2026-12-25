import { describe, expect, it } from "vitest";
import { cicloDaLua } from "./ciclo";
import { lerMes, mesEsoterico, mesVizinho } from "./mes";

const AGORA = new Date("2026-12-24T18:00:00Z");

describe("o ciclo da Lua", () => {
  const ciclo = cicloDaLua(AGORA);
  it("começa hoje e dá uma volta quase inteira", () => {
    expect(ciclo).toHaveLength(30);
    expect(ciclo[0]).toMatchObject({ iso: "2026-12-24", data: "24 de dezembro" });
    const volta = (ciclo[29]!.angulo - ciclo[0]!.angulo + 360) % 360;
    expect(Math.min(volta, 360 - volta)).toBeLessThan(25);
  });
  it("tem as quatro viradas, cada uma com a hora e com o nome no dia certo", () => {
    const viradas = ciclo.filter((n) => n.exata);
    expect(viradas.map((n) => n.fase).sort()).toEqual(["cheia", "crescente", "minguante", "nova"]);
    for (const n of viradas) expect(n.exata).toMatch(/^\d{2}:\d{2}$/);
    const cheia = viradas.find((n) => n.fase === "cheia")!;
    expect(cheia.luz).toBeGreaterThan(97);
  });
});

describe("o mês esotérico", () => {
  it("cobre o mês inteiro, com o regente certo em cada dia da semana", () => {
    const { dias } = mesEsoterico(2026, 12);
    expect(dias).toHaveLength(31);
    expect(dias[23]).toMatchObject({ dia: 24, semana: 4, regente: { planeta: "jupiter", arcanjo: "Tzadkiel" }, sol: "Capricórnio" });
    expect(mesEsoterico(2028, 2).dias).toHaveLength(29);
  });
  it("marca o Natal, o solstício de verão e a entrada do Sol em Capricórnio", () => {
    const { dias } = mesEsoterico(2026, 12);
    expect(dias[24]!.marcos.map((m) => m.nome)).toContain("Natal do Cristo");
    expect(dias[20]!.marcos.map((m) => m.nome)).toEqual(expect.arrayContaining(["Solstício de verão", "O Sol entra em Capricórnio"]));
  });
  it("vale para o hemisfério de quem mora no Brasil", () => {
    expect(mesEsoterico(2027, 6).dias.flatMap((d) => d.marcos).map((m) => m.nome)).toContain("Solstício de inverno");
    expect(mesEsoterico(2027, 3).dias.flatMap((d) => d.marcos).map((m) => m.nome)).toEqual(expect.arrayContaining(["Equinócio de outono", "Páscoa da Pedra Movida"]));
  });
  it("cada mês tem uma entrada do Sol, e a frase não chama de hoje um outro dia", () => {
    for (let mes = 1; mes <= 12; mes++) {
      const { dias } = mesEsoterico(2027, mes);
      expect(dias.flatMap((d) => d.marcos).filter((m) => m.tipo === "sol"), `mês ${mes}`).toHaveLength(1);
      for (const d of dias) expect(d.frase).not.toMatch(/\bhoje\b/i);
    }
  });
});

describe("a troca de mês", () => {
  it("abre o mês pedido e volta para o de hoje quando o pedido não serve", () => {
    expect(lerMes("2027-02", AGORA)).toEqual({ ano: 2027, mes: 2 });
    for (const ruim of [undefined, "2027-13", "2031-01", "x", "2027-2"]) expect(lerMes(ruim, AGORA)).toEqual({ ano: 2026, mes: 12 });
  });
  it("passa de um ano para o outro e para no limite", () => {
    expect(mesVizinho(2026, 12, 1, AGORA)).toBe("2027-01");
    expect(mesVizinho(2027, 1, -1, AGORA)).toBe("2026-12");
    expect(mesVizinho(2027, 12, 1, AGORA)).toBeNull();
    expect(mesVizinho(2025, 12, -1, AGORA)).toBeNull();
  });
  it("hoje mostra a mesma Lua que a página da Lua", () => {
    const agora = new Date("2026-12-24T23:30:00Z");
    expect(mesEsoterico(2026, 12, agora).dias[23]!.lua).toEqual(cicloDaLua(agora)[0]);
  });
});
