import { describe, expect, it } from "vitest";
import { conferirCodinome, conferirSenha, emailInterno, normalizarCodinome, senhaProvisoria } from "./credencial";

describe("codinome", () => {
  it("normaliza: tira espaços e põe em minúsculas", () => {
    expect(normalizarCodinome("  Hermes.3AM ")).toBe("hermes.3am");
  });

  it("um nome comum vira o codinome: sem acento, espaço vira ponto, o resto cai fora", () => {
    for (const [nome, cod] of [["Iara Luz", "iara.luz"], ["  Anúbis   do Sul ", "anubis.do.sul"], ["Mãe d'Água", "mae.dagua"], ["☥ Ísis", "isis"]] as const) {
      expect(normalizarCodinome(nome)).toBe(cod);
      expect(conferirCodinome(normalizarCodinome(nome))).toBeNull();
    }
  });

  it("codinome de quem já é da casa não muda", () => {
    for (const c of ["abc", "hermes.3am", "thoth_7", "sol-negro", "a..b", "fim."]) expect(normalizarCodinome(c)).toBe(c);
  });

  it("nome que não deixa três letras é recusado", () => {
    for (const n of ["Jô", "太陽", "☥☥☥", ""]) expect(conferirCodinome(normalizarCodinome(n))).toMatch(/pelo menos 3/);
  });

  it("aceita letras, números, ponto, traço e sublinhado, de 3 a 24", () => {
    for (const c of ["abc", "hermes.3am", "thoth_7", "sol-negro", "a".repeat(24)]) expect(conferirCodinome(c)).toBeNull();
  });

  it("recusa curto, longo, acento, espaço, @ e começo com símbolo", () => {
    for (const c of ["ab", "a".repeat(25), "anúbis", "dois nomes", "a@b", ".oculto", "-traco", "_sub"]) {
      expect(conferirCodinome(c)).not.toBeNull();
    }
  });

  it("vira um identificador interno que nunca recebe e-mail", () => {
    expect(emailInterno("Hermes.3AM")).toBe("hermes.3am@membros.anubis.invalid");
  });
});

describe("senha", () => {
  it("exige de 8 a 72 caracteres e que as duas confiram", () => {
    expect(conferirSenha("1234567", "1234567")).not.toBeNull();
    expect(conferirSenha("a".repeat(73), "a".repeat(73))).not.toBeNull();
    expect(conferirSenha("segredo-bom", "segredo-mau")).not.toBeNull();
    expect(conferirSenha("segredo-bom", "segredo-bom")).toBeNull();
  });

  it("gera senha provisória de 12 caracteres sem letras ambíguas", () => {
    const s = senhaProvisoria();
    expect(s).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789]{12}$/);
    expect(senhaProvisoria()).not.toBe(s);
  });
});
