import { expect, it } from "vitest";
import { ehTipoPixEscola, mostrarPix, normalizarPixEscola } from "./pix";

it("a chave é guardada como o banco reconhece e mostrada como se lê", () => {
  expect(normalizarPixEscola("cnpj", "11.222.333/0001-81")).toBe("11222333000181");
  expect(mostrarPix("cnpj", "11222333000181")).toBe("11.222.333/0001-81");
  expect(normalizarPixEscola("telefone", "85 99999-0000")).toBe("+5585999990000");
  expect(mostrarPix("telefone", "+5585999990000")).toBe("(85) 99999-0000");
  expect(mostrarPix("email", "casa@escola.com")).toBe("casa@escola.com");
});
it("recusa chave que não é do tipo escolhido", () => {
  expect(normalizarPixEscola("cnpj", "11.222.333/0001-80")).toBeNull();
  expect(normalizarPixEscola("email", "casa")).toBeNull();
  expect(ehTipoPixEscola("boleto")).toBe(false);
});
