import { describe, expect, it } from "vitest";
import { filtrosAtivos, lerFiltros } from "./filtros";

describe("filtros da Biblioteca", () => {
  it("lê filtros válidos e mapeia trecho→texto", () => {
    expect(lerFiltros({ tipo: "trecho", natureza: "pratico", tradicao: "egito" })).toEqual({ tipo: "texto", natureza: "pratico", tradicao: "egito" });
    expect(lerFiltros({ tipo: "verbete" })).toEqual({ tipo: "verbete" });
  });
  it("ignora valores inválidos e repetidos", () => {
    expect(lerFiltros({ tipo: "foo", natureza: "xyz", tradicao: "atlantida" })).toEqual({});
    expect(lerFiltros({ tipo: "texto" })).toEqual({});
    expect(lerFiltros({ natureza: ["pratico", "historico"] })).toEqual({});
    expect(lerFiltros({})).toEqual({});
  });
  it("lê a estante só quando ela existe", () => {
    expect(lerFiltros({ estante: "magia" })).toEqual({ estante: "magia" });
    expect(lerFiltros({ estante: "atlantida" })).toEqual({});
    expect(filtrosAtivos({ estante: "egito" })).toBe(true);
  });
  it("sabe se há filtro ativo", () => {
    expect(filtrosAtivos({})).toBe(false);
    expect(filtrosAtivos({ natureza: "pratico" })).toBe(true);
  });
});
