import { describe, expect, it } from "vitest";
import { cpfValido, formatarCpf, limparCpf, mascararCpf } from "./cpf";

describe("CPF", () => {
  it("aceita CPF com dígitos verificadores certos, com ou sem pontuação", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
  });
  it("recusa dígito errado, todos iguais e tamanho errado", () => {
    expect(cpfValido("52998224726")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("5299822472")).toBe(false);
    expect(cpfValido("")).toBe(false);
  });
  it("limpa, mascara e formata", () => {
    expect(limparCpf(" 529.982.247-25 ")).toBe("52998224725");
    expect(mascararCpf("52998224725")).toBe("***.982.247-**");
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
  });
});
