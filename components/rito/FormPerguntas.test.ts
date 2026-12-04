// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("@/app/rito/acoes", () => ({ salvarRespostas: vi.fn(async () => ({})) }));

import { FormPerguntas } from "./FormPerguntas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const perguntas = Array.from({ length: 7 }, (_, k) => ({
  texto: `Pergunta ${k + 1}`,
  opcoes: Array.from({ length: 4 }, (_, i) => ({ texto: `P${k + 1} opção ${i + 1}` })),
})) as unknown as Parameters<typeof FormPerguntas>[0]["perguntas"];

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  // Menos movimento: sem a transição entre perguntas, que no jsdom não termina.
  window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  vi.useFakeTimers();
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(FormPerguntas, { perguntas })));
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
  vi.useRealTimers();
});

const acesos = () => el.querySelectorAll('g.tracos-giro path[data-aceso="1"]').length;
const opcao = (texto: string) => [...el.querySelectorAll("button")].find((b) => b.textContent?.includes(texto)) as HTMLButtonElement;
async function responder(k: number, i: number) {
  act(() => opcao(`P${k} opção ${i}`).click());
  await act(async () => {
    vi.advanceTimersByTime(1500);
  });
}

it("começa sem traços e cada resposta acende a ponta da pergunta", async () => {
  expect(acesos()).toBe(0);
  await responder(1, 3);
  expect(acesos()).toBe(3);
  expect(el.textContent).toContain("Pergunta 2");
});

it("com as sete respondidas o selo se fecha", async () => {
  for (let k = 1; k <= 7; k++) await responder(k, ((k - 1) % 4) + 1);
  expect(el.querySelector("[data-fechada]")?.getAttribute("data-fechada")).toBe("1");
  expect(acesos()).toBe(7 * 3 + 7);
});
