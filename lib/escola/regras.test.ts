import { describe, expect, it } from "vitest";
import { MAX_ARQUIVO, nomeSeguro, validarPublicacao } from "./regras";

describe("publicações da turma", () => {
  it("exige texto para recados e anotações", () => {
    expect(validarPublicacao("recado", "", 0)).toBeTruthy();
    expect(validarPublicacao("anotacao", "conteúdo", 0)).toBeNull();
  });
  it("aceita arquivo sem texto e respeita o tamanho", () => {
    expect(validarPublicacao("arquivo", "", 1)).toBeNull();
    expect(validarPublicacao("arquivo", "", 0)).toBeTruthy();
    expect(validarPublicacao("arquivo", "", MAX_ARQUIVO + 1)).toBeTruthy();
  });
  it("limpa separadores e caracteres de controle do nome", () => {
    expect(nomeSeguro("../notas\n.pdf")).toBe(".. notas .pdf");
  });
});
