// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { apagarRascunho, apagarRascunhoSe, guardarRascunho, lerRascunhos, type Rascunho } from "./rascunho";

afterEach(() => localStorage.clear());

const R: Rascunho = { id: "11111111-1111-4111-8111-111111111111", dono: "eu", texto: "offline", caminho: "/biblioteca/v/x", ancora: null, conhecidaEm: null, em: 7 };

describe("rascunho do caderno no aparelho", () => {
  it("guarda, lista e apaga", () => {
    guardarRascunho(R);
    expect(lerRascunhos("eu")).toEqual([R]);
    apagarRascunho(R.id);
    expect(lerRascunhos("eu")).toEqual([]);
  });
  it("chave corrompida é ignorada", () => {
    localStorage.setItem("anubis:caderno:rascunho:zzz", "{oops");
    localStorage.setItem("anubis:caderno:rascunho:yyy", JSON.stringify({ id: 3 }));
    guardarRascunho(R);
    expect(lerRascunhos("eu")).toEqual([R]);
  });
  it("gravação de um texto mais antigo não apaga o rascunho mais novo", () => {
    guardarRascunho({ ...R, texto: "abcd" });
    apagarRascunhoSe(R.id, "abc");
    expect(lerRascunhos("eu").map((r) => r.texto)).toEqual(["abcd"]);
    apagarRascunhoSe(R.id, "abcd");
    expect(lerRascunhos("eu")).toEqual([]);
  });
  it("rascunho de outra pessoa (aparelho compartilhado) nunca é entregue e é descartado", () => {
    guardarRascunho({ ...R, dono: "outra" });
    guardarRascunho({ ...R, id: "22222222-2222-4222-8222-222222222222" });
    expect(lerRascunhos("eu").map((r) => r.dono)).toEqual(["eu"]);
    expect(localStorage.getItem(`anubis:caderno:rascunho:${R.id}`)).toBeNull();
  });
  it("rascunho antigo sem dono é descartado", () => {
    const semDono: Partial<Rascunho> = { ...R };
    delete semDono.dono;
    localStorage.setItem(`anubis:caderno:rascunho:${R.id}`, JSON.stringify(semDono));
    expect(lerRascunhos("eu")).toEqual([]);
  });
});
