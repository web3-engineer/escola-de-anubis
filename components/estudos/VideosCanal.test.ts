// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it } from "vitest";
import { VideosCanal } from "./VideosCanal";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ids = ["AAAAAAAAAA1", "AAAAAAAAAA2", "AAAAAAAAAA3", "AAAAAAAAAA4", "AAAAAAAAAA5", "AAAAAAAAAA6"];
const videos = ids.map((id, i) => ({ id, titulo: i === 1 ? "#fy #tarot" : `Vídeo ${i + 1} #fy`, publicado: `2026-11-2${i}T00:00:00Z` }));

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function montar(props: { videoSelecionado?: string } = {}) {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(VideosCanal, { videos, ...props })));
}
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});
const secao = () => el.querySelector("details#videos") as HTMLDetailsElement;
const abrirSecao = () => act(() => { secao().open = true; secao().dispatchEvent(new Event("toggle")); });
const botao = (texto: RegExp) => [...el.querySelectorAll("button")].find((b) => texto.test(b.textContent ?? "")) as HTMLButtonElement;

it("começa recolhida, com a contagem e o vídeo mais recente, sem carregar nenhum player", () => {
  montar();
  expect(secao().open).toBe(false);
  expect(el.querySelector("summary")?.textContent).toContain("6 vídeos");
  expect(el.querySelector("summary")?.textContent).toContain("Vídeo 1");
  expect(el.querySelector("iframe")).toBeNull();
});

it("aberta, lista 4 vídeos com títulos limpos e mostra os outros no botão", () => {
  montar();
  abrirSecao();
  const itens = () => el.querySelectorAll("li[data-video]");
  expect(itens()).toHaveLength(4);
  expect(itens()[0]!.textContent).toContain("Vídeo 1");
  expect(itens()[0]!.textContent).not.toContain("#fy");
  expect(itens()[1]!.textContent).toContain("Vídeo do canal");
  act(() => botao(/Mostrar mais \(2\)/).click());
  expect(itens()).toHaveLength(6);
  expect(el.querySelector("iframe")).toBeNull();
});

it("carrega o player só do vídeo aberto, um de cada vez", () => {
  montar();
  abrirSecao();
  const abrir = (i: number) => act(() => (el.querySelectorAll("li[data-video] button[aria-expanded]")[i] as HTMLButtonElement).click());
  abrir(0);
  expect(el.querySelectorAll("iframe")).toHaveLength(1);
  expect(el.querySelector("iframe")?.src).toContain("AAAAAAAAAA1");
  abrir(2);
  expect(el.querySelectorAll("iframe")).toHaveLength(1);
  expect(el.querySelector("iframe")?.src).toContain("AAAAAAAAAA3");
  abrir(2);
  expect(el.querySelector("iframe")).toBeNull();
});

it("o vídeo do aviso abre a seção e o player dele, mesmo fora dos 4 primeiros", () => {
  montar({ videoSelecionado: "AAAAAAAAAA6" });
  expect(secao().open).toBe(true);
  expect(el.querySelectorAll("iframe")).toHaveLength(1);
  expect(el.querySelector("iframe")?.src).toContain("AAAAAAAAAA6");
});
