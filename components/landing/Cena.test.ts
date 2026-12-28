// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Cena } from "./Cena";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("pausa a animação quando a abertura sai da tela e retoma quando volta", () => {
  let avisar!: (entries: { isIntersecting: boolean }[]) => void;
  const disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(cb: typeof avisar) { avisar = cb; }
    observe() {}
    disconnect = disconnect;
  });
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  const host = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(host);
  act(() => raiz.render(createElement(Cena)));
  const cena = host.querySelector(".cena")!;
  expect(host.querySelector("canvas")).toBeNull();
  act(() => avisar([{ isIntersecting: false }]));
  expect(cena.hasAttribute("data-cena-fora")).toBe(true);
  act(() => avisar([{ isIntersecting: true }]));
  expect(cena.hasAttribute("data-cena-fora")).toBe(false);
  act(() => raiz.unmount());
  expect(disconnect).toHaveBeenCalledOnce();
  host.remove();
  vi.unstubAllGlobals();
});
