import { describe, expect, it } from "vitest";
import { recomendarProduto } from "./loja";

const prefs = { userId: "membro-1", fuso: "America/Fortaleza", inicio: "22:00", fim: "08:00", ativo: true, ultimoAviso: null, pushHoje: false };
const semana = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 10, 23 + i, 18, 0)));

describe("recomendações da loja", () => {
  it("seleciona no máximo um dia por semana e aponta a um produto", () => {
    const avisos = semana.map((data) => recomendarProduto(data, prefs)).filter(Boolean);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]?.href).toMatch(/^\/loja\?produto=\d+$/);
    expect(avisos[0]?.corpo).not.toMatch(/desconto|cura|promoção/i);
  });
  it("respeita opt-in, silêncio, intervalo e outro push já enviado", () => {
    const dia = semana.find((d) => recomendarProduto(d, prefs))!;
    expect(recomendarProduto(dia, { ...prefs, ativo: false })).toBeNull();
    expect(recomendarProduto(dia, { ...prefs, inicio: "14:00", fim: "19:00" })).toBeNull();
    expect(recomendarProduto(dia, { ...prefs, ultimoAviso: new Date(dia.getTime() - 86400000).toISOString() })).toBeNull();
    expect(recomendarProduto(dia, { ...prefs, pushHoje: true })).toBeNull();
  });
});
