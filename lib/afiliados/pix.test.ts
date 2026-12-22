import { describe, expect, it } from "vitest";
import { TIPOS_PIX, normalizarChavePix } from "./pix";

describe("normalizarChavePix", () => {
  it("CPF vira só dígitos e precisa ser válido", () => {
    expect(normalizarChavePix("cpf", "529.982.247-25")).toBe("52998224725");
    expect(normalizarChavePix("cpf", "123")).toBeNull();
  });
  it("e-mail vai para minúsculas, sem espaços", () => {
    expect(normalizarChavePix("email", " Ana@Exemplo.COM ")).toBe("ana@exemplo.com");
    expect(normalizarChavePix("email", "ana@")).toBeNull();
  });
  it("telefone ganha +55 e precisa de DDD", () => {
    expect(normalizarChavePix("telefone", "(11) 98765-4321")).toBe("+5511987654321");
    expect(normalizarChavePix("telefone", "+55 11 3456-7890")).toBe("+551134567890");
    expect(normalizarChavePix("telefone", "98765-4321")).toBeNull();
  });
  it("chave aleatória é um UUID em minúsculas", () => {
    expect(normalizarChavePix("aleatoria", "123E4567-E89B-42D3-A456-426614174000")).toBe("123e4567-e89b-42d3-a456-426614174000");
    expect(normalizarChavePix("aleatoria", "xyz")).toBeNull();
  });
  it("tem os quatro tipos com rótulos", () => {
    expect(TIPOS_PIX.map((t) => t.rotulo)).toEqual(["CPF", "E-mail", "Telefone", "Chave aleatória"]);
  });
});
