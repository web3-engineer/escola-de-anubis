// @vitest-environment jsdom
import { expect, it } from "vitest";
import { contarLetras } from "./contar";

function raiz(html: string) {
  const el = document.createElement("div");
  el.innerHTML = html;
  return el;
}

it("soma texto, senha e área de texto", () => {
  expect(contarLetras(raiz(`<input value="abc"><input type="password" value="12345"><textarea>xy</textarea>`))).toBe(10);
});

it("data e hora preenchidas valem 4 cada; vazias não contam", () => {
  expect(contarLetras(raiz(`<input type="date" value="1990-01-02"><input type="time" value=""><input type="time" value="10:30">`))).toBe(8);
});

it("ignora oculto, caixa de marcar, rádio, botão e desabilitado", () => {
  const html = `<input type="hidden" value="segredo"><input type="checkbox" value="on" checked><input type="radio" value="x">
    <input type="submit" value="Enviar"><input value="nao" disabled><input value="sim">`;
  expect(contarLetras(raiz(html))).toBe(3);
});

it("campo sem valor conta zero", () => {
  expect(contarLetras(raiz(`<input><textarea></textarea>`))).toBe(0);
});
