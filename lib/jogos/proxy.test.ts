import { expect, it } from "vitest";
import { config } from "../../proxy";

it("os arquivos do jogo não passam pelo login: um desvio guardado por um ano deixaria o jogo sem abrir", () => {
  const passa = new RegExp(`^${config.matcher[0]}$`);
  expect(passa.test("/jogos/tarot/v2/jogo.wasm.br")).toBe(false);
  expect(passa.test("/ritual")).toBe(true);
});
