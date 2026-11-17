import { describe, expect, it } from "vitest";
import { luaDoDia } from "./luaDoDia";

describe("luaDoDia", () => {
  it("lua cheia em 2026-11-24 (±1 dia)", () => {
    for (const d of ["2026-11-23", "2026-11-24", "2026-11-25"]) {
      const l = luaDoDia(new Date(`${d}T12:00:00Z`));
      expect(l.fase).toBe("cheia");
      expect(l.iluminacao).toBeGreaterThan(0.9);
    }
  });
  it("lua nova em 2026-11-09 (±1 dia), em Escorpião", () => {
    for (const d of ["2026-11-08", "2026-11-09", "2026-11-10"]) expect(luaDoDia(new Date(`${d}T12:00:00Z`)).fase).toBe("nova");
    expect(luaDoDia(new Date("2026-11-09T12:00:00Z")).signo).toBe("escorpiao");
  });
  it("crescente e minguante entre elas", () => {
    expect(luaDoDia(new Date("2026-11-17T12:00:00Z")).fase).toBe("crescente");
    expect(luaDoDia(new Date("2026-12-01T12:00:00Z")).fase).toBe("minguante");
  });
});
