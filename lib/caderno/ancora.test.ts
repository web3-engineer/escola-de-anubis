import { describe, expect, it } from "vitest";
import { ancoraDoHash } from "./ancora";

describe("ancoraDoHash", () => {
  it("tira o # e decodifica", () => {
    expect(ancoraDoHash("#I-40")).toBe("I-40");
    expect(ancoraDoHash("#Intro-6")).toBe("Intro-6");
    expect(ancoraDoHash("")).toBeNull();
  });
  it("hash malformado não quebra", () => {
    expect(ancoraDoHash("#%E0%A4")).toBeNull();
  });
});
