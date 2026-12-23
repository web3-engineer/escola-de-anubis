// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, expect, it } from "vitest";
import { CHAVE_BARRA, ROTEIRO_BARRA } from "@/lib/tema/barra";
import { useBarra } from "./useBarra";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const Teste = () => {
  const { fina, alternar } = useBarra();
  return createElement("button", { onClick: alternar }, fina ? "fina" : "aberta");
};
beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.barra;
});

it("recolhe, guarda a escolha e abre de novo", () => {
  const el = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(el);
  act(() => raiz.render(createElement(Teste)));
  const b = el.querySelector("button")!;
  act(() => b.click());
  expect([b.textContent, document.documentElement.dataset.barra, localStorage.getItem(CHAVE_BARRA)]).toEqual(["fina", "fina", "fina"]);
  act(() => b.click());
  expect([b.textContent, document.documentElement.dataset.barra, localStorage.getItem(CHAVE_BARRA)]).toEqual(["aberta", undefined, "aberta"]);
  act(() => raiz.unmount());
});

it("a próxima visita já nasce recolhida", () => {
  localStorage.setItem(CHAVE_BARRA, "fina");
  new Function(ROTEIRO_BARRA)();
  expect(document.documentElement.dataset.barra).toBe("fina");
});
