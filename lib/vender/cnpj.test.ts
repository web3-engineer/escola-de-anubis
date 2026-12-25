import { expect, it } from "vitest";
import { cnpjValido, formatarCnpj, limparCnpj } from "./cnpj";

it("confere os dígitos, com ou sem pontuação", () => {
  expect(cnpjValido("11.222.333/0001-81")).toBe(true);
  expect(cnpjValido("11222333000180")).toBe(false);
  expect(cnpjValido("00000000000000")).toBe(false);
  expect(cnpjValido("123")).toBe(false);
});
it("aceita o CNPJ com letras", () => {
  expect(cnpjValido("12.ABC.345/01DE-35")).toBe(true);
  expect(cnpjValido("12abc34501de35")).toBe(true);
  expect(cnpjValido("12ABC34501DE36")).toBe(false);
});
it("escreve do jeito que se lê", () => expect(formatarCnpj(limparCnpj("12abc34501de35"))).toBe("12.ABC.345/01DE-35"));
