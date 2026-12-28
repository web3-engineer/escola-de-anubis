// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { COMECOU, ESCOLHEU, OBJETO, REVELADA } from "@/lib/jogos/tarot";

// O clique de verdade usa um MouseEvent que o jsdom não aceita: aqui só se contam os toques.
const { tocarNoMeio } = vi.hoisted(() => ({ tocarNoMeio: vi.fn() }));
vi.mock("@/lib/jogos/toqueParaMouse", () => ({ tocarNoMeio, toqueParaMouse: () => () => {} }));
const { JogoTarot } = await import("./JogoTarot");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("abrir não sorteia, escolher sorteia, e depois de uma falha o baralho não se toca sozinho", async () => {
  vi.useFakeTimers();
  const SendMessage = vi.fn();
  const Quit = vi.fn(async () => {});
  window.createUnityInstance = async () => ({ Quit, SendMessage });
  const onCortar = vi.fn();
  const raiz = createRoot(document.body.appendChild(document.createElement("div")));
  const montar = (falhas: number) => act(async () => raiz.render(createElement(JogoTarot, { onCortar, falhas, sorteada: null, onLer() {}, onSair() {}, onSemJogo() {} })));
  await montar(0);
  await act(async () => { document.head.querySelector<HTMLScriptElement>("script[src$='jogo.loader.js']")!.onload!(new Event("load")); });
  await act(async () => { vi.advanceTimersByTime(800); });
  expect(tocarNoMeio).toHaveBeenCalled();
  await act(async () => { window.dispatchEvent(new Event(COMECOU)); });
  expect(onCortar).not.toHaveBeenCalled();
  await act(async () => { window.dispatchEvent(new Event(ESCOLHEU)); });
  expect(onCortar).toHaveBeenCalledOnce();

  const antes = tocarNoMeio.mock.calls.length;
  await montar(1);
  await act(async () => { vi.advanceTimersByTime(5000); });
  expect(SendMessage).toHaveBeenCalledWith(OBJETO, "Recomecar");
  expect(tocarNoMeio).toHaveBeenCalledTimes(antes);
  expect(onCortar).toHaveBeenCalledOnce();
  const onOutra = vi.fn();
  const leitura = { carta: { n: 1, titulo: "O Mago", resumo: "" }, invertida: false } as Parameters<typeof JogoTarot>[0]["sorteada"];
  await act(async () => raiz.render(createElement(JogoTarot, { onCortar, falhas: 1, sorteada: leitura, leitura: createElement("p", null, "Minha leitura"), onOutra, onLer() {}, onSair() {}, onSemJogo() {} })));
  await act(async () => window.dispatchEvent(new Event(REVELADA)));
  const botao = (texto: string) => [...document.body.querySelectorAll("button")].find((b) => b.textContent === texto)!;
  await act(async () => botao("Revelar significado").click());
  expect(document.body.textContent).toContain("Minha leitura");
  expect(Quit).not.toHaveBeenCalled();
  await act(async () => botao("Voltar à mesa").click());
  expect(document.body.textContent).not.toContain("Minha leitura");
  expect(Quit).not.toHaveBeenCalled();
  await act(async () => botao("Revelar significado").click());
  SendMessage.mockClear();
  await act(async () => botao("Tirar outra carta").click());
  expect(SendMessage).toHaveBeenCalledWith(OBJETO, "Recomecar");
  expect(onOutra).toHaveBeenCalledOnce();
  expect(onCortar).toHaveBeenCalledOnce();
  expect(Quit).not.toHaveBeenCalled();
  await act(async () => raiz.unmount());
  vi.useRealTimers();
});
