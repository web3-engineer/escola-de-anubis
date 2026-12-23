import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { vi } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** Monta um componente no jsdom com "menos movimento" ligado (as transições não terminam no jsdom); `calmo: false` desliga. */
export function abrirTela(no: ReactNode, { calmo = true } = {}) {
  window.matchMedia = ((q: string) => ({ matches: calmo && q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(no));
  const botao = (t: RegExp) => [...el.querySelectorAll("button")].find((b) => t.test(b.textContent ?? ""));
  return {
    el,
    titulo: () => el.querySelector("h1")?.textContent,
    alerta: () => el.querySelector("[role=alert]")?.textContent,
    botao,
    tocar: async (t: RegExp) => {
      const b = botao(t);
      if (!b) throw new Error(`sem botão ${t}: ${el.textContent}`);
      await act(async () => b.click());
    },
    escrever: (seletor: string, valor: string) =>
      act(() => {
        const i = el.querySelector<HTMLInputElement>(seletor)!;
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(i, valor);
        i.dispatchEvent(new Event("input", { bubbles: true }));
      }),
    remontar: (novo: ReactNode) => act(() => root.render(novo)),
    fechar: () => {
      act(() => root.unmount());
      el.remove();
    },
  };
}
