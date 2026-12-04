// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Tracos } from "./Tracos";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  // minLength só vale depois de edição do usuário; pattern vale para valor definido no teste.
  // Sem requestAnimationFrame real no jsdom: roda na hora.
  globalThis.requestAnimationFrame = (cb: FrameRequestCallback) => {
    cb(0);
    return 0;
  };
  globalThis.cancelAnimationFrame = () => {};
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});

function montar(filhos: ReturnType<typeof createElement>) {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(Tracos, { figura: "octograma", simples: true } as Parameters<typeof Tracos>[0], filhos)));
}
const formulario = () => createElement("form", null, createElement("input", { name: "a", required: true, pattern: ".{3,}" }));
const campo = () => el.querySelector("input") as HTMLInputElement;
const acesos = () => el.querySelectorAll('g.tracos-giro path[data-aceso="1"]').length;
const escrever = (texto: string) =>
  act(() => {
    campo().value = texto;
    campo().dispatchEvent(new Event("input", { bubbles: true }));
  });

it("cada letra acende um traço e apagar desfaz", () => {
  montar(formulario());
  expect(acesos()).toBe(0);
  escrever("ab");
  expect(acesos()).toBe(2);
  escrever("");
  expect(acesos()).toBe(0);
});

it("formulário válido fecha a figura e acende todos os traços", () => {
  montar(formulario());
  escrever("abc");
  const raiz = el.querySelector("[data-fechada]")!;
  expect(raiz.getAttribute("data-fechada")).toBe("1");
  expect(acesos()).toBe(16);
  escrever("ab");
  expect(raiz.getAttribute("data-fechada")).toBe("0");
  expect(acesos()).toBe(2);
});

it("a figura é só decoração e não quebra sem formulário", () => {
  montar(createElement("p", null, "nada"));
  expect(el.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  expect(acesos()).toBe(0);
});
