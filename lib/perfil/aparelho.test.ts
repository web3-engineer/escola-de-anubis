// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { limparDadosDoAparelho } from "./aparelho";

afterEach(() => localStorage.clear());

describe("limparDadosDoAparelho", () => {
  it("apaga rascunhos do caderno e o rastro de leitura; mantém o tamanho da letra e chaves de outros apps", () => {
    localStorage.setItem("anubis:caderno:rascunho:x", "{}");
    localStorage.setItem("anubis:progresso:kybalion", "{}");
    localStorage.setItem("anubis:ultimo-verbete", "{}");
    localStorage.setItem("anubis:letra", "3");
    localStorage.setItem("outro:app", "1");
    limparDadosDoAparelho();
    expect(Object.keys(localStorage).sort()).toEqual(["anubis:letra", "outro:app"]);
  });
});
