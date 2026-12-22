import { describe, expect, it } from "vitest";
import { origemDe } from "./origem";

describe("origemDe", () => {
  it("usa http no localhost e https fora dele", () => {
    expect(origemDe(new Headers({ host: "localhost:3100" }))).toBe("http://localhost:3100");
    expect(origemDe(new Headers({ host: "escola.app" }))).toBe("https://escola.app");
  });
  it("respeita os cabeçalhos do proxy", () => {
    expect(origemDe(new Headers({ host: "escola.app", "x-forwarded-proto": "https" }))).toBe("https://escola.app");
    expect(origemDe(new Headers({ host: "interno", "x-forwarded-host": "escola.app", "x-forwarded-proto": "https" }))).toBe("https://escola.app");
  });
});
