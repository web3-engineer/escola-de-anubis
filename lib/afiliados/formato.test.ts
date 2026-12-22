import { describe, expect, it } from "vitest";
import { formatarData, formatarReais, reaisParaCentavos } from "./formato";

describe("formatos", () => {
  it("formata reais com espaço comum", () => {
    expect(formatarReais(123456)).toBe("R$ 1.234,56");
    expect(formatarReais(0)).toBe("R$ 0,00");
    expect(formatarReais(-1200)).toBe("-R$ 12,00");
  });
  it("formata a data no horário de Brasília", () => {
    expect(formatarData("2026-12-08T02:30:00Z")).toBe("07/12/2026");
  });
  it("lê reais digitados", () => {
    expect(reaisParaCentavos("50")).toBe(5000);
    expect(reaisParaCentavos("50,00")).toBe(5000);
    expect(reaisParaCentavos("1.234,5")).toBe(123450);
    expect(reaisParaCentavos("abc")).toBeNull();
    expect(reaisParaCentavos("")).toBeNull();
  });
});
