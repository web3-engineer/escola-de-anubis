import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
vi.mock("@/components/mesa/useDiaLocal", () => ({ useDiaLocal: () => ({ hoje: "2026-12-25" }) }));
vi.mock("@/lib/ritual/acoes", () => ({ marcarPratica: () => {} }));
const { ObjetivosDoDia } = await import("./ObjetivosDoDia");
const objetivo = { id: "a", dia: "2026-12-25", titulo: "O Sol", pratica: "A prática do Sol", concluida: false };
it("só mostra objetivos de cartas tiradas hoje, incluindo várias tiragens", () => {
  const html = renderToStaticMarkup(createElement(ObjetivosDoDia, { objetivos: [objetivo, { ...objetivo, id: "b", titulo: "A Lua" }, { ...objetivo, id: "c", dia: "2026-12-24", titulo: "Ontem" }] }));
  expect(html).toContain("O Sol");
  expect(html).toContain("A Lua");
  expect(html).not.toContain("Ontem");
  expect(renderToStaticMarkup(createElement(ObjetivosDoDia, { objetivos: [] }))).toBe("");
});
