import { describe, expect, it } from "vitest";
import { previaDaPagina } from "./previa";

describe("previaDaPagina", () => {
  it("pega as duas primeiras linhas com texto", () => {
    expect(previaDaPagina("\n\nsonhei com um cão\n\nera negro\nterceira")).toBe("sonhei com um cão · era negro");
  });
  it("corta linhas longas com reticências", () => {
    expect(previaDaPagina("a".repeat(200))).toBe("a".repeat(140) + "…");
  });
  it("página vazia tem prévia própria", () => {
    expect(previaDaPagina("   ")).toBe("(página em branco)");
  });
});
