import { describe, expect, it } from "vitest";
import { ehModo3am } from "./modo3am";

describe("ehModo3am", () => {
  it("é 3AM entre 0h e 4h59", () => {
    expect(ehModo3am(new Date(2026, 0, 1, 0, 0))).toBe(true);
    expect(ehModo3am(new Date(2026, 0, 1, 3, 0))).toBe(true);
    expect(ehModo3am(new Date(2026, 0, 1, 4, 59))).toBe(true);
  });
  it("não é 3AM a partir das 5h nem antes da meia-noite", () => {
    expect(ehModo3am(new Date(2026, 0, 1, 5, 0))).toBe(false);
    expect(ehModo3am(new Date(2026, 0, 1, 23, 59))).toBe(false);
  });
});
