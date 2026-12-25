// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RITMO, usePresenca } from "./usePresenca";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
const el = document.createElement("div");
const Peca = ({ pensando, calmo }: { pensando: boolean; calmo: boolean }) => createElement("i", null, String(usePresenca(pensando, calmo)));
const por = (pensando: boolean, calmo = false) => act(() => root.render(createElement(Peca, { pensando, calmo })));
const passar = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
beforeEach(() => { vi.useFakeTimers(); root = createRoot(el); });
afterEach(() => { act(() => root.unmount()); vi.useRealTimers(); });

it("em silêncio, aparece depois que o portal se abre, se recolhe e volta", () => {
  por(false);
  expect(el.textContent).toBe("false");
  passar(RITMO.calado.chega);
  expect(el.textContent).toBe("true");
  passar(RITMO.calado.fica);
  expect(el.textContent).toBe("false");
  passar(RITMO.calado.some);
  expect(el.textContent).toBe("true");
});
it("com uma pergunta, vem logo; quando termina de responder, está à vista", () => {
  por(true);
  passar(RITMO.pensando.chega);
  expect(el.textContent).toBe("true");
  passar(RITMO.pensando.fica);
  expect(el.textContent).toBe("false");
  por(false);
  passar(0);
  expect(el.textContent).toBe("true");
});
it("para quem pede menos movimento, ele só está lá", () => {
  por(false, true);
  expect(el.textContent).toBe("true");
});
