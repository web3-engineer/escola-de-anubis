import { describe, expect, it } from "vitest";
import { validarDadosFiscais } from "./validar";

const f = (o: Record<string, string>) => {
  const d = new FormData();
  for (const [k, v] of Object.entries(o)) d.set(k, v);
  return d;
};
const bom = { nome: "  Ana Maria   Souza ", cpf: "529.982.247-25", pix_tipo: "email", pix_chave: "Ana@Exemplo.com" };

describe("validarDadosFiscais", () => {
  it("normaliza os dados válidos", () => {
    expect(validarDadosFiscais(f(bom))).toEqual({
      ok: true,
      dados: { nome: "Ana Maria Souza", cpf: "52998224725", pixTipo: "email", pixChave: "ana@exemplo.com" },
    });
  });
  it("pede o nome completo", () => {
    expect(validarDadosFiscais(f({ ...bom, nome: "Ana" }))).toEqual({ ok: false, erro: "Escreva o nome completo, como no documento." });
    expect(validarDadosFiscais(f({ ...bom, nome: "Ana Maria Souza ".repeat(10) }))).toEqual({ ok: false, erro: "Escreva o nome completo, como no documento." });
  });
  it("confere o CPF", () => {
    expect(validarDadosFiscais(f({ ...bom, cpf: "52998224726" }))).toEqual({ ok: false, erro: "Confira o CPF: os números não batem." });
  });
  it("confere a chave Pix para o tipo", () => {
    expect(validarDadosFiscais(f({ ...bom, pix_tipo: "telefone" }))).toEqual({ ok: false, erro: "Confira a chave Pix para o tipo escolhido." });
    expect(validarDadosFiscais(f({ ...bom, pix_tipo: "boleto" }))).toEqual({ ok: false, erro: "Confira a chave Pix para o tipo escolhido." });
  });
});
