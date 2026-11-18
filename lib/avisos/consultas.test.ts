import { describe, expect, it } from "vitest";
import { formatarAviso } from "./consultas";

const agora = new Date("2026-11-19T15:00:00Z"); // 12:00 em São Paulo
const aviso = (criada_em: string, href: string | null = "/ritual") => ({ criada_em, titulo: "Escola de Anúbis", corpo: "Seu ritual de hoje está pronto.", href });

describe("formatarAviso", () => {
  it("de hoje: 'hoje às HH:mm' no fuso da pessoa", () => {
    expect(formatarAviso(aviso("2026-11-19T12:00:00Z"), agora, "America/Sao_Paulo").quando).toBe("hoje às 09:00");
  });

  it("de ontem: 'ontem'", () => {
    expect(formatarAviso(aviso("2026-11-18T12:00:00Z"), agora, "America/Sao_Paulo").quando).toBe("ontem");
  });

  it("mais antigo: dd/MM", () => {
    expect(formatarAviso(aviso("2026-11-10T12:00:00Z"), agora, "America/Sao_Paulo").quando).toBe("10/11");
  });

  it("usa o dia LOCAL: 02:30Z de 19/11 ainda é 18/11 em São Paulo", () => {
    expect(formatarAviso(aviso("2026-11-19T02:30:00Z"), agora, "America/Sao_Paulo").quando).toBe("ontem");
  });

  it("preserva título, corpo e href (inclusive nulo)", () => {
    expect(formatarAviso(aviso("2026-11-19T12:00:00Z"), agora, "America/Sao_Paulo")).toMatchObject({ titulo: "Escola de Anúbis", corpo: "Seu ritual de hoje está pronto.", href: "/ritual" });
    expect(formatarAviso(aviso("2026-11-19T12:00:00Z", null), agora, "America/Sao_Paulo").href).toBeNull();
  });

  it("sem fuso informado, usa o de São Paulo", () => {
    expect(formatarAviso(aviso("2026-11-19T12:00:00Z"), agora).quando).toBe("hoje às 09:00");
  });
});
