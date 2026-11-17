import path from "node:path";
import { describe, expect, it } from "vitest";
import { lerFicha, listarFichas } from "./fichas";

const RAIZ = path.join(__dirname, "__fixtures__");

describe("fichas da Alquimia", () => {
  it("Sala A lista todas, em ordem alfabética", () => {
    expect(listarFichas("a", RAIZ).map((f) => f.slug)).toEqual(["alecrim", "lavanda"]);
  });
  it("Sala B só mostra ficha revisada pelo dono", () => {
    expect(listarFichas("b", RAIZ).map((f) => f.slug)).toEqual(["rape"]);
    expect(lerFicha("ayahuasca", RAIZ)).toBeNull();
    expect(lerFicha("rape", RAIZ)).toMatchObject({ sala: "b", titulo: "Rapé", corpo: "Corpo B2." });
  });
  it("lê ficha da Sala A com campos; slug inválido → null", () => {
    expect(lerFicha("lavanda", RAIZ)).toMatchObject({ sala: "a", cientifico: "Lavandula angustifolia", contraindicacoes: ["gestação"] });
    expect(lerFicha("../x", RAIZ)).toBeNull();
  });
});
