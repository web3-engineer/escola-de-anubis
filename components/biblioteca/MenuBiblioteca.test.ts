// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { MenuBiblioteca } from "./MenuBiblioteca";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));

function linhas(props: { cursos: boolean; videos: boolean }) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  act(() => root.render(createElement(MenuBiblioteca, props)));
  const r = [...el.querySelectorAll("a")].map((a) => [a.querySelector("[data-titulo]")?.textContent, a.getAttribute("href")]);
  act(() => root.unmount());
  el.remove();
  return r;
}

it("sem cursos nem vídeos mostra Livros, Meus livros, Textos, Dogmas e Terra", () => {
  expect(linhas({ cursos: false, videos: false })).toEqual([
    ["Livros", "#livros"],
    ["Meus livros", "/biblioteca/meus"],
    ["Textos", "#textos"],
    ["Dogmas", "/igreja#dogmas"],
    ["Terra", "/ressonancia"],
  ]);
});

it("com cursos e vídeos mostra todas as linhas, levando ao Fórum", () => {
  expect(linhas({ cursos: true, videos: true })).toEqual([
    ["Livros", "#livros"],
    ["Meus livros", "/biblioteca/meus"],
    ["Textos", "#textos"],
    ["Dogmas", "/igreja#dogmas"],
    ["Terra", "/ressonancia"],
    ["Cursos", "/forum/aulas#cursos"],
    ["Vídeos", "/forum/aulas#videos"],
  ]);
});

it("mostra só o que existe: vídeos sem cursos", () => {
  expect(linhas({ cursos: false, videos: true }).map((l) => l[0])).toEqual(["Livros", "Meus livros", "Textos", "Dogmas", "Terra", "Vídeos"]);
});
