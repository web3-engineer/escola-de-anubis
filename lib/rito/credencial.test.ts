import { describe, expect, it } from "vitest";
import { conferirCodinome, conferirSenha, emailInterno, normalizarCodinome, senhaProvisoria } from "./credencial";

describe("codinome", () => {
  it("normaliza: tira espaços e põe em minúsculas", () => {
    expect(normalizarCodinome("  Hermes.3AM ")).toBe("hermes.3am");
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
