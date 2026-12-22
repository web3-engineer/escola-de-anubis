import { describe, expect, it } from "vitest";
import { nomeDoGrau, nomesDoNascimento } from "./nomes72";

/** Êxodo 14:19, 20 e 21, só as letras, sem formas finais (texto massorético, domínio público). */
const V19 = "ויסעמלאכהאלהימההלכלפנימחנהישראלוילכמאחריהמויסעעמודהעננמפניהמויעמדמאחריהמ";
const V20 = "ויבאבינמחנהמצרימובינמחנהישראלויהיהעננוהחשכויאראתהלילהולאקרבזהאלזהכלהלילה";
const V21 = "ויטמשהאתידועלהימויולכיהוהאתהימברוחקדימעזהכלהלילהוישמאתהימלחרבהויבקעוהמימ";

describe("os 72 Nomes", () => {
  it("são os que saem do Êxodo: o versículo do meio lido de trás para a frente", () => {
    expect([V19, V20, V21].map((v) => v.length)).toEqual([72, 72, 72]);
    const deTras = [...V20].reverse();
    const doTexto = [...V19].map((a, i) => a + deTras[i] + V21[i]);
    expect(Array.from({ length: 72 }, (_, i) => nomeDoGrau(i * 5 + 1).trigrama)).toEqual(doTexto);
  });
  it("um a cada cinco graus, a partir de 0° de Áries", () => {
    expect(nomeDoGrau(0)).toMatchObject({ n: 1, nome: "Vehuiah" });
    expect(nomeDoGrau(4.999).n).toBe(1);
    expect(nomeDoGrau(35.14)).toMatchObject({ n: 8, nome: "Cahethel" });
    expect(nomeDoGrau(359.99)).toMatchObject({ n: 72, nome: "Mumiah" });
  });
  it("sem a hora, há um ou dois possíveis, e o verdadeiro está entre eles", () => {
    const lugar = { lat: -8.05, lon: -34.9, fusoIana: "America/Recife" };
    let dois = 0;
    for (let i = 0; i < 40; i++) {
      const data = new Date(Date.UTC(1991, 0, 1 + i * 9)).toISOString().slice(0, 10);
      const possiveis = nomesDoNascimento({ data, hora: null, ...lugar }).map((n) => n.n);
      if (possiveis.length === 2) dois++;
      for (const hora of ["00:10", "11:00", "23:40"]) expect(possiveis).toContain(nomesDoNascimento({ data, hora, ...lugar })[0]!.n);
    }
    expect(dois).toBeGreaterThan(0);
  });
});
