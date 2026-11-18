import { describe, expect, it } from "vitest";
import { autorizadoCron } from "./cron";

describe("autorizadoCron", () => {
  it("aceita o Bearer certo", () => {
    expect(autorizadoCron("Bearer abc", "abc")).toBe(true);
  });

  it("recusa cabeçalho ausente, errado ou em formato diferente", () => {
    expect(autorizadoCron(null, "abc")).toBe(false);
    expect(autorizadoCron("Bearer x", "abc")).toBe(false);
    expect(autorizadoCron("Bearer abc ", "abc")).toBe(false);
    expect(autorizadoCron("bearer abc", "abc")).toBe(false);
    expect(autorizadoCron("abc", "abc")).toBe(false);
  });

  it("falha fechada quando o segredo não está configurado", () => {
    expect(autorizadoCron("Bearer abc", undefined)).toBe(false);
    expect(autorizadoCron("Bearer ", "")).toBe(false);
    expect(autorizadoCron("Bearer ", undefined)).toBe(false);
  });
});
