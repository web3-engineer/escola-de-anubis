import { describe, expect, it } from "vitest";
import { decidirLimite, inicioDoDia } from "./limite";

describe("limite diário do Oráculo", () => {
  it("a 20ª pergunta passa, a 21ª não; admin nunca é barrado", () => {
    expect(decidirLimite(19, 20, false)).toEqual({ ok: true, restantes: 1 });
    expect(decidirLimite(20, 20, false)).toEqual({ ok: false, restantes: 0 });
    expect(decidirLimite(500, 20, true)).toEqual({ ok: true, restantes: null });
  });
  it("o dia começa à meia-noite de São Paulo", () => {
    expect(inicioDoDia(new Date("2026-11-18T02:30:00Z")).toISOString()).toBe("2026-11-17T03:00:00.000Z");
    expect(inicioDoDia(new Date("2026-11-18T03:30:00Z")).toISOString()).toBe("2026-11-18T03:00:00.000Z");
  });
});
