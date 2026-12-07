import { describe, expect, it } from "vitest";
import { luaDoDia } from "@/lib/astro/luaDoDia";
import { dataEmSaoPaulo, dataPorExtenso, diaDaSemana, momentoPorExtenso, PALAVRAS_FASE, proximasFases, regenteDoDia, semana, TEXTO_FASE } from "./dia";

describe("regenteDoDia", () => {
  it("domingo é do Sol e de Miguel", () => {
    expect(regenteDoDia(new Date("2026-12-06T15:00:00Z"))).toMatchObject({ planeta: "sol", arcanjo: "Miguel", simbolo: "☉" });
  });

  it("usa o dia de São Paulo, não o de UTC", () => {
    // 02h30 UTC de domingo = 23h30 de sábado em São Paulo
    expect(regenteDoDia(new Date("2026-12-06T02:30:00Z")).planeta).toBe("saturno");
    // 03h30 UTC de domingo = 00h30 de domingo em São Paulo
    expect(regenteDoDia(new Date("2026-12-06T03:30:00Z")).planeta).toBe("sol");
  });

  it("quinta é de Júpiter e de Tzadkiel", () => {
    expect(regenteDoDia(new Date("2026-12-03T15:00:00Z"))).toMatchObject({ planeta: "jupiter", nome: "Júpiter", arcanjo: "Tzadkiel" });
  });
});

describe("dataEmSaoPaulo e dataPorExtenso", () => {
  it("dá a data local de São Paulo", () => {
    expect(dataEmSaoPaulo(new Date("2026-12-06T02:30:00Z"))).toEqual({ ano: 2026, mes: 12, dia: 5, semana: 6 });
    expect(dataPorExtenso(new Date("2026-12-06T02:30:00Z"))).toBe("5 de dezembro");
    expect(dataPorExtenso(new Date("2026-12-06T15:00:00Z"))).toBe("6 de dezembro");
  });
});

describe("proximasFases", () => {
  const desde = new Date("2026-12-01T00:00:00Z");
  const f = proximasFases(desde, 30);

  it("lista as fases em ordem, dentro da janela", () => {
    expect(f.length).toBeGreaterThanOrEqual(3);
    expect(f.every((x, i) => i === 0 || x.quando > f[i - 1]!.quando)).toBe(true);
    expect(f.every((x) => x.quando >= desde && x.quando < new Date("2026-12-31T00:00:01Z"))).toBe(true);
  });

  it("cada fase bate com a classificação de luaDoDia", () => {
    for (const x of f) expect(luaDoDia(new Date(x.quando.getTime() + 3600_000)).fase).toBe(x.fase);
  });
});

describe("semana", () => {
  it("são sete dias a partir de hoje, com os regentes em ordem", () => {
    const s = semana(new Date("2026-12-06T15:00:00Z"));
    expect(s).toHaveLength(7);
    expect(s.map((d) => d.regente.planeta)).toEqual(["sol", "lua", "marte", "mercurio", "jupiter", "venus", "saturno"]);
    expect(s[0]!.data.toISOString()).toBe("2026-12-06T15:00:00.000Z");
    expect(s[0]!.fase).toBe(luaDoDia(s[0]!.data).fase);
  });

  it("perto da meia-noite usa o dia de São Paulo", () => {
    const s = semana(new Date("2026-12-06T02:30:00Z"));
    expect(s[0]!.data.toISOString()).toBe("2026-12-05T15:00:00.000Z");
    expect(s[0]!.regente.planeta).toBe("saturno");
  });
});

describe("textos das fases", () => {
  it("toda fase tem palavras, o que pede e três práticas", () => {
    for (const fase of ["nova", "crescente", "cheia", "minguante"] as const) {
      expect(PALAVRAS_FASE[fase]).toBeTruthy();
      expect(TEXTO_FASE[fase].pede.length).toBeGreaterThan(40);
      expect(TEXTO_FASE[fase].praticas).toHaveLength(3);
    }
  });
});

describe("formatos de data", () => {
  it("momentoPorExtenso dá dia da semana, data e hora de São Paulo", () => {
    expect(momentoPorExtenso(new Date("2026-12-06T02:30:00Z"))).toBe("sábado, 5 de dezembro às 23:30");
  });
  it("diaDaSemana dá o nome do dia em São Paulo", () => {
    expect(diaDaSemana(new Date("2026-12-06T02:30:00Z"))).toBe("sábado");
    expect(diaDaSemana(new Date("2026-12-07T15:00:00Z"))).toBe("segunda-feira");
  });
});
