import { describe, expect, it } from "vitest";
import { REFERENCIAS_ASTROLOGICAS, referenciasAstrologicas } from "./referenciasAstrologicas";

describe("referências astrológicas", () => {
  it("identifica fonte e limites sem atribuir orbes próprios à obra antiga", () => {
    expect(new Set(REFERENCIAS_ASTROLOGICAS.map((r) => r.id)).size).toBe(REFERENCIAS_ASTROLOGICAS.length);
    for (const r of REFERENCIAS_ASTROLOGICAS) {
      expect(new URL(r.fonte).protocol).toBe("https:");
      expect(r.obra.length).toBeGreaterThan(5);
      expect(r.cobertura.length).toBeGreaterThan(20);
      expect(referenciasAstrologicas()).toContain(r.fonte);
    }
    expect(referenciasAstrologicas()).toMatch(/Não valida os orbes modernos/);
  });
});
