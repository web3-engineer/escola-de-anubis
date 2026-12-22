import { describe, expect, it } from "vitest";
import { dataHebraica, nascimentoHebraico } from "./hebraico";

const recife = { lat: -8.05, lon: -34.9, fusoIana: "America/Recife" };

describe("data hebraica", () => {
  // Conferidas no conversor do Hebcal e em festas de data conhecida (Rosh Hashaná de 5784, Pessach de 5784).
  it.each([
    ["1990-04-25", 30, "Nisan", 5750, "aries"],
    ["2023-09-16", 1, "Tishrei", 5784, "libra"],
    ["2024-04-23", 15, "Nisan", 5784, "aries"],
    ["2024-02-15", 6, "Adar I", 5784, "peixes"],
    ["2024-03-15", 5, "Adar II", 5784, "peixes"],
  ])("%s", (data, dia, mes, ano, signo) => {
    expect(dataHebraica(data)).toEqual({ dia, mes, ano, signo });
  });
  it("reconhece todos os meses por dois séculos", () => {
    for (let d = Date.UTC(1900, 0, 1); d < Date.UTC(2100, 0, 1); d += 9 * 86_400_000) expect(() => dataHebraica(new Date(d).toISOString().slice(0, 10))).not.toThrow();
  });
  it("vira ao pôr do sol, no lugar do nascimento", () => {
    const em = (hora: string) => nascimentoHebraico({ data: "1990-04-25", hora, ...recife });
    expect(em("02:00").datas[0]).toMatchObject({ dia: 30, mes: "Nisan" });
    expect(em("16:30").datas[0]).toMatchObject({ dia: 30, mes: "Nisan" });
    expect(em("18:30:00").datas[0]).toMatchObject({ dia: 1, mes: "Iyar", signo: "touro" });
    // Em Reykjavik, no fim de abril, às 18h30 ainda é dia claro.
    expect(nascimentoHebraico({ data: "1990-04-25", hora: "18:30", lat: 64.15, lon: -21.94, fusoIana: "Atlantic/Reykjavik" }).datas[0]).toMatchObject({ dia: 30, mes: "Nisan" });
  });
  it("sem a hora, mostra dois meses só quando ele virava naquela noite", () => {
    expect(nascimentoHebraico({ data: "1990-04-25", hora: null, ...recife })).toMatchObject({ diaCerto: false, datas: [{ mes: "Nisan" }, { mes: "Iyar" }] });
    expect(nascimentoHebraico({ data: "1990-04-10", hora: null, ...recife }).datas).toHaveLength(1);
  });
});
