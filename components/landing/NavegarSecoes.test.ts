// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NavegarSecoes } from "./NavegarSecoes";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let raiz: Root;
let pagina: HTMLElement;
let scroll: ReturnType<typeof vi.fn>;
let mudouSecao: (entradas: { isIntersecting: boolean }[]) => void;

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class { constructor(cb: typeof mudouSecao) { mudouSecao = cb; } observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("innerHeight", 800);
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 3200 });
  scroll = vi.fn();
  vi.stubGlobal("scrollTo", scroll);
  pagina = document.createElement("div");
  pagina.className = "landing";
  pagina.innerHTML = '<main><section><p>Conteúdo</p><textarea></textarea></section></main><div id="montagem"></div>';
  document.body.appendChild(pagina);
  raiz = createRoot(pagina.querySelector("#montagem")!);
  act(() => raiz.render(createElement(NavegarSecoes)));
});
afterEach(() => { act(() => raiz.unmount()); pagina.remove(); vi.unstubAllGlobals(); delete (document.documentElement as unknown as { scrollHeight?: number }).scrollHeight; });

it("uma rolagem avança um quadro e campos editáveis continuam livres", () => {
  const texto = pagina.querySelector("p")!;
  const roda = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });
  texto.dispatchEvent(roda);
  expect(roda.defaultPrevented).toBe(true);
  expect(scroll).toHaveBeenCalledWith({ top: 704, behavior: "smooth" });
  scroll.mockClear();
  const campo = new WheelEvent("wheel", { deltaY: 100, bubbles: true, cancelable: true });
  pagina.querySelector("textarea")!.dispatchEvent(campo);
  expect(campo.defaultPrevented).toBe(false);
  expect(scroll).not.toHaveBeenCalled();
});

it("um gesto vertical avança e o gesto horizontal não é bloqueado", () => {
  const texto = pagina.querySelector("p")!;
  const evento = (tipo: string, x: number, y: number) => {
    const e = new Event(tipo, { bubbles: true, cancelable: true });
    Object.defineProperties(e, { touches: { value: tipo === "touchend" ? [] : [{ clientX: x, clientY: y }] }, changedTouches: { value: [{ clientX: x, clientY: y }] } });
    texto.dispatchEvent(e);
    return e;
  };
  evento("touchstart", 50, 300);
  const mover = evento("touchmove", 52, 180);
  evento("touchend", 52, 180);
  expect(mover.defaultPrevented).toBe(true);
  expect(scroll).toHaveBeenCalledWith({ top: 704, behavior: "smooth" });
  scroll.mockClear();
  evento("touchstart", 50, 300);
  const lateral = evento("touchmove", 160, 290);
  evento("touchend", 160, 290);
  expect(lateral.defaultPrevented).toBe(false);
  expect(scroll).not.toHaveBeenCalled();
});

it("as transições recomeçam sem medir o layout da página", () => {
  const malha = pagina.querySelector(".landing-matriz")!;
  act(() => mudouSecao([{ isIntersecting: true }]));
  expect(malha.classList.contains("ativa-a")).toBe(false);
  act(() => mudouSecao([{ isIntersecting: true }]));
  expect(malha.classList.contains("ativa-a")).toBe(true);
  act(() => mudouSecao([{ isIntersecting: true }]));
  expect(malha.classList.contains("ativa-a")).toBe(false);
  expect(malha.classList.contains("ativa-b")).toBe(true);
});
