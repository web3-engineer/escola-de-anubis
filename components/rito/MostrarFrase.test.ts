// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

const replace = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

import { MostrarFrase } from "./MostrarFrase";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FRASE = "abrir barco chuva dente esfera farol";
let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function montar(props: { seguir?: { href: string | (() => Promise<string>); rotulo?: string } } = {}) {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(MostrarFrase, { frase: FRASE, ...props })));
}
afterEach(() => {
  act(() => root.unmount());
  el.remove();
  replace.mockClear();
  refresh.mockClear();
});
const botao = (texto: RegExp) => [...el.querySelectorAll("button")].find((b) => texto.test(b.textContent ?? "")) as HTMLButtonElement | undefined;
const caixa = () => el.querySelector("input[type=checkbox]") as HTMLInputElement;

it("mostra as 6 palavras numeradas", () => {
  montar();
  const itens = [...el.querySelectorAll("li")];
  expect(itens).toHaveLength(6);
  expect(itens[0].textContent).toContain("1");
  expect(itens[0].textContent).toContain("abrir");
  expect(itens[5].textContent).toContain("6");
  expect(itens[5].textContent).toContain("farol");
});

it("Seguir fica desabilitado até marcar Anotei, e então leva ao destino", () => {
  montar({ seguir: { href: "/rito/nascimento" } });
  expect(botao(/seguir/i)?.disabled).toBe(true);
  act(() => caixa().click());
  expect(botao(/seguir/i)?.disabled).toBe(false);
  act(() => botao(/seguir/i)!.click());
  expect(replace).toHaveBeenCalledWith("/rito/nascimento");
  expect(refresh).toHaveBeenCalled();
});

it("sem seguir, mostra a caixa e o Copiar mas não o botão Seguir", () => {
  montar();
  expect(caixa()).not.toBeNull();
  expect(botao(/copiar/i)).toBeDefined();
  expect(botao(/seguir/i)).toBeUndefined();
});

it("destino que falha ao ser descoberto: vai para /rito/entrar", async () => {
  montar({ seguir: { href: () => Promise.reject(new Error("Failed to fetch")) } });
  act(() => caixa().click());
  await act(async () => botao(/seguir/i)!.click());
  expect(replace).toHaveBeenCalledWith("/rito/entrar");
  expect(refresh).toHaveBeenCalled();
});

it("Seguir não dispara duas vezes enquanto descobre o destino", async () => {
  let soltar!: (h: string) => void;
  const href = vi.fn(() => new Promise<string>((r) => (soltar = r)));
  montar({ seguir: { href } });
  act(() => caixa().click());
  await act(async () => botao(/seguir/i)!.click());
  expect(botao(/seguir/i)?.disabled).toBe(true);
  await act(async () => botao(/seguir/i)!.click());
  expect(href).toHaveBeenCalledTimes(1);
  await act(async () => soltar("/templo"));
  expect(replace).toHaveBeenCalledTimes(1);
  expect(replace).toHaveBeenCalledWith("/templo");
});
