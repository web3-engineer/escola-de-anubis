// @vitest-environment jsdom
import { act, createElement, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { PublicarTurma } from "./PublicarTurma";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock("@/lib/escola/acoes", () => ({ publicar: async () => ({}) }));
vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));

it("oferece recado, anotação, arquivo, aula e lousa para quem transmite", () => {
  const el = document.createElement("div");
  const root = createRoot(el);
  act(() => root.render(createElement(PublicarTurma, { sala: "turma", podeTransmitir: true })));
  expect(el.textContent).toContain("Recado");
  expect(el.textContent).toContain("Anotação");
  expect(el.querySelector('a[href="/live/nova"]')).not.toBeNull();
  expect(el.querySelector('a[href="/live/nova?lousa=1"]')).not.toBeNull();
  const arquivo = [...el.querySelectorAll("button")].find((b) => b.textContent === "Arquivo")!;
  act(() => arquivo.click());
  expect(el.querySelector('input[type="file"]')).not.toBeNull();
  expect(el.querySelector('input[name="tipo"]')?.getAttribute("value")).toBe("arquivo");
  act(() => root.unmount());
});

it("permite ao aluno entrar na live, sem iniciar uma transmissão por fora", () => {
  const el = document.createElement("div");
  const root = createRoot(el);
  act(() => root.render(createElement(PublicarTurma, { sala: "turma", podeTransmitir: false, live: "123" })));
  expect(el.querySelector('a[href="/live/123"]')).not.toBeNull();
  expect(el.querySelector('a[href="/live/nova"]')).toBeNull();
  act(() => root.unmount());
});
