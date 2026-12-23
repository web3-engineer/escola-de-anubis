import { describe, expect, it } from "vitest";
import { pascoa, proximosDiasSantos } from "./diasSantos";

describe("pascoa", () => {
  it.each([[2026, 4, 5], [2027, 3, 28], [2028, 4, 16], [2030, 4, 21]])("%i cai em %i/%i", (ano, mes, dia) => {
    expect(pascoa(ano)).toEqual({ mes, dia });
  });
});

describe("proximosDiasSantos", () => {
  it("vem em ordem e nenhum já passou", () => {
    const dias = proximosDiasSantos(new Date("2026-12-22T15:00:00Z"));
    expect(dias.map((d) => d.slug)).toEqual(["natal", "pascoa", "criacao", "pentecostes", "abrigo", "balanca"]);
    expect(dias[0]).toMatchObject({ iso: "2026-12-25", faltam: 3 });
    expect(dias[1]!.iso).toBe("2027-03-28");
    expect(dias[3]!.iso).toBe("2027-05-16");
  });
  it("no próprio dia a festa aparece como hoje", () => {
    expect(proximosDiasSantos(new Date("2026-12-25T23:00:00Z"))[0]).toMatchObject({ slug: "natal", faltam: 0 });
  });
  it("usa o dia de São Paulo: 1h UTC do dia 26 ainda é Natal aqui", () => {
    expect(proximosDiasSantos(new Date("2026-12-26T01:00:00Z"))[0]).toMatchObject({ slug: "natal", faltam: 0 });
  });
});
