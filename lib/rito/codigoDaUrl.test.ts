import { expect, it } from "vitest";
import { codigoDaUrl } from "./codigoDaUrl";

it("limpa e põe em maiúsculas", () => {
  expect(codigoDaUrl(" anubis-abc123def456 ")).toBe("ANUBIS-ABC123DEF456");
});

it("com vários valores usa o primeiro", () => {
  expect(codigoDaUrl(["ANUBIS-X1Y2Z3W4V5U6", "outro"])).toBe("ANUBIS-X1Y2Z3W4V5U6");
});

it("devolve vazio para o que não é código", () => {
  expect(codigoDaUrl("<script>")).toBe("");
  expect(codigoDaUrl(undefined)).toBe("");
  expect(codigoDaUrl("A".repeat(40))).toBe("");
});
