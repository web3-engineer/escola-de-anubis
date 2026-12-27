// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { SeletorTemas } from "./SeletorTemas";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("permite escolher até três temas e os inclui no formulário", () => {
  const el = document.createElement("div"); const root = createRoot(el);
  act(() => root.render(createElement(SeletorTemas, {})));
  const caixas = [...el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
  act(() => { caixas[0]!.click(); caixas[1]!.click(); caixas[2]!.click(); });
  expect(JSON.parse(el.querySelector<HTMLInputElement>('input[name="temas"]')!.value)).toEqual(["astrologia", "tarot", "egito"]);
  expect(caixas[3]!.disabled).toBe(true);
  act(() => caixas[0]!.click());
  expect(caixas[3]!.disabled).toBe(false);
  act(() => root.unmount());
});
