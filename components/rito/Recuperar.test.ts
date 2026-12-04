// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/lib/rito/recuperar", () => ({
  recuperarComFrase: vi.fn(async () => ({})),
  pedirAjuda: vi.fn(async () => ({})),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

import { Recuperar } from "./Recuperar";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function montar() {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(Recuperar)));
}
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});
const aba = (texto: RegExp) => [...el.querySelectorAll("[role=tab]")].find((b) => texto.test(b.textContent ?? "")) as HTMLButtonElement;
const campo = (nome: string) => el.querySelector(`[name=${nome}]`) as HTMLInputElement | null;

it("começa em 'Tenho a frase', com frase e senha nova", () => {
  montar();
  expect(campo("frase")).not.toBeNull();
  expect(campo("senha")).not.toBeNull();
  expect(campo("repetir")).not.toBeNull();
  expect(campo("contato")).toBeNull();
});

it("na aba 'Não tenho a frase' mostra os campos do pedido, com contato obrigatório", () => {
  montar();
  act(() => aba(/não tenho a frase/i).click());
  expect(campo("frase")).toBeNull();
  expect(campo("contato")?.required).toBe(true);
  expect(campo("codinome")?.required).toBe(false);
  expect(campo("mensagem")?.required).toBe(false);
  act(() => aba(/tenho a frase/i).click());
  expect(campo("frase")).not.toBeNull();
});
