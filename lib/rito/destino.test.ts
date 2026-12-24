import { expect, it } from "vitest";
import { destinoPorEtapa } from "./destino";

it("manda cada etapa para a tela certa", () => {
  expect(destinoPorEtapa("convite")).toBe("/rito/convite");
  expect(destinoPorEtapa("nascimento")).toBe("/rito/nascimento");
  expect(destinoPorEtapa("perguntas")).toBe("/rito/nascimento");
  expect(destinoPorEtapa("completo")).toBe("/templo");
  expect(destinoPorEtapa(null)).toBe("/rito/convite");
});
