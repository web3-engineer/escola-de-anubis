// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { NOME_FASE } from "@/lib/astro/luaDoDia";
import { faseDoCiclo } from "@/lib/templo/dia";
import { Hoje } from "./Hoje";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => vi.useRealTimers());

it("mostra o dia de São Paulo, o arcanjo, o planeta e a fase da Lua de agora", () => {
  const agora = new Date("2026-12-03T15:00:00Z"); // quinta-feira
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(agora);
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(Hoje)));
  const texto = el.textContent ?? "";
  expect(el.querySelector("h2")!.textContent!.toUpperCase()).toBe("HOJE, 3 DE DEZEMBRO");
  expect(texto).toContain("Tzadkiel");
  expect(texto).toContain("Júpiter");
  expect(texto).toContain("expansão, sabedoria, generosidade");
  expect(texto).toContain(NOME_FASE[faseDoCiclo(agora)]);
  act(() => root.unmount());
  el.remove();
});
