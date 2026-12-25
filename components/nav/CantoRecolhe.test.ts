// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { CantoRecolhe } from "./CantoRecolhe";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const rolar = (y: number) => {
  Object.defineProperty(window, "scrollY", { value: y, configurable: true });
  window.dispatchEvent(new Event("scroll"));
};
const some = () => "descendo" in document.documentElement.dataset;

it("os botões do canto somem ao descer, voltam ao subir e nunca faltam no topo", () => {
  const raiz = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => raiz.render(createElement(CantoRecolhe)));
  rolar(60); expect(some()).toBe(false);
  rolar(300); expect(some()).toBe(true);
  rolar(290); expect(some()).toBe(true); // um tremor do dedo não os chama
  rolar(250); expect(some()).toBe(false);
  rolar(600); expect(some()).toBe(true);
  rolar(0); expect(some()).toBe(false);
  rolar(400);
  act(() => raiz.unmount());
  expect(some()).toBe(false);
});
