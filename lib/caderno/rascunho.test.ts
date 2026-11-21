// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { apagarRascunho, guardarRascunho, lerRascunhos, type Rascunho } from "./rascunho";

afterEach(() => localStorage.clear());

const R: Rascunho = { id: "11111111-1111-4111-8111-111111111111", texto: "offline", caminho: "/biblioteca/v/x", ancora: null, conhecidaEm: null, em: 7 };

describe("rascunho do caderno no aparelho", () => {
  it("guarda, lista e apaga", () => {
    guardarRascunho(R);
    expect(lerRascunhos()).toEqual([R]);
    apagarRascunho(R.id);
    expect(lerRascunhos()).toEqual([]);
  });
  it("chave corrompida é ignorada", () => {
    localStorage.setItem("anubis:caderno:rascunho:zzz", "{oops");
    localStorage.setItem("anubis:caderno:rascunho:yyy", JSON.stringify({ id: 3 }));
    guardarRascunho(R);
    expect(lerRascunhos()).toEqual([R]);
  });
});
