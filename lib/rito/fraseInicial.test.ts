import { expect, it } from "vitest";
import { podeGerarPrimeiraFrase as pode } from "./fraseInicial";

const agora = new Date("2026-12-21T12:00:00Z");
const perfil = (rito_etapa: string, codinome: string | null = "ankh") => ({ rito_etapa, codinome });

it("no rito pode, mesmo numa conta antiga", () => {
  expect(pode(perfil("perguntas"), ["2026-01-01T00:00:00Z"], agora)).toBe(true);
});
it("rito completo: só nas primeiras 24 h da conta", () => {
  expect(pode(perfil("completo"), ["2026-12-21T11:50:00Z"], agora)).toBe(true);
  expect(pode(perfil("completo"), ["2026-12-20T12:00:01Z"], agora)).toBe(true);
  expect(pode(perfil("completo"), ["2026-12-20T12:00:00Z"], agora)).toBe(false);
});
it("sem data confiável ou sem codinome, não pode", () => {
  expect(pode(perfil("completo"), [undefined], agora)).toBe(false);
  expect(pode(perfil("nascimento", null), ["2026-12-21T11:50:00Z"], agora)).toBe(false);
});
it("conta antiga que completou o rito agora: pode; aviso velho não reabre a janela", () => {
  expect(pode(perfil("completo"), ["2026-12-01T12:00:00Z", "2026-12-21T11:59:00Z"], agora)).toBe(true);
  expect(pode(perfil("completo"), ["2026-12-01T12:00:00Z", "2026-12-02T12:00:00Z"], agora)).toBe(false);
});
