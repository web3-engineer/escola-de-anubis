// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Mapa } from "@/lib/astro/tipos";
import { Revelacao } from "./Revelacao";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pos = (lon: number) => ({ lon, signo: "aries" as const, grau: lon % 30, casa: null, retrogrado: false });
const mapa = {
  versao: 1,
  horaConhecida: false,
  corpos: { sol: pos(15), lua: pos(200) },
  asc: null,
  mc: null,
  cuspides: null,
  sistemaCasas: null,
  nodoNorte: { ...pos(310), casa: null },
  raios: { alma: null, personalidade: 3, dominante: 5 },
} as unknown as Mapa;
const capitulo = { n: 2, nome: "Capítulo de teste", tema: "Um tema" } as unknown as Parameters<typeof Revelacao>[0]["capitulo"];

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.useFakeTimers();
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(Revelacao, { nome: "Centelha", mapa, capitulo })));
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
  vi.useRealTimers();
});

const acesos = () => el.querySelectorAll('g.tracos-giro path[data-aceso="1"]').length;
const avancar = (ms: number) => act(() => vi.advanceTimersByTime(ms));

it("a roda, os pontos e por fim o polígono e a estrela acendem no ritmo da revelação", () => {
  expect(acesos()).toBe(0);
  avancar(150);
  expect(acesos()).toBe(36);
  avancar(600); // Sol
  expect(acesos()).toBe(38);
  avancar(3000); // Lua, Nodo (sem Ascendente), polígono de 3 lados e estrela de 5 pontas
  expect(acesos()).toBe(36 + 2 * 3 + 3 + 5);
  expect(el.querySelector("svg.tracos")?.getAttribute("data-fechada")).toBe("1");
});
