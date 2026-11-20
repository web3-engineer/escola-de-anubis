import { describe, expect, it } from "vitest";
import { diaLocal, fusoValido } from "./dia";

describe("diaLocal", () => {
  it("segue o fuso", () => {
    expect(diaLocal(new Date("2026-11-19T02:30:00Z"), "America/Sao_Paulo")).toBe("2026-11-18");
    expect(diaLocal(new Date("2026-11-19T02:30:00Z"), "Asia/Tokyo")).toBe("2026-11-19");
  });

  it("a virada da meia-noite separa os dias", () => {
    expect(diaLocal(new Date("2026-11-19T02:59:00Z"), "America/Sao_Paulo")).toBe("2026-11-18");
    expect(diaLocal(new Date("2026-11-19T03:01:00Z"), "America/Sao_Paulo")).toBe("2026-11-19");
  });

  it("horário de verão: 01:30 EDT de 1/11/2026 ainda é dia 1", () => {
    expect(diaLocal(new Date("2026-11-01T05:30:00Z"), "America/New_York")).toBe("2026-11-01");
  });
});

describe("fusoValido", () => {
  it("aceita nomes IANA", () => {
    expect(fusoValido("America/Fortaleza")).toBe(true);
  });

  it("recusa nome desconhecido, vazio e lixo", () => {
    for (const x of ["Marte/Fobos", "", "UTC+3 ; drop"]) expect(fusoValido(x)).toBe(false);
  });
});
