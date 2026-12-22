// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const gerarFraseInicial = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock("@/lib/rito/recuperar", () => ({ gerarFraseInicial: (...a: unknown[]) => gerarFraseInicial(...a), fraseAnotada: async () => {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));
vi.mock("@/components/rito/OfertaDigital", () => ({ OfertaDigital: () => createElement("p", null, "oferta-digital") }));

import { PrimeiraFrase } from "./PrimeiraFrase";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FRASE = "abrir barco chuva dente esfera farol";
let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function montar() {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(PrimeiraFrase, { destino: "/rito/nascimento" })));
}
beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});
const botao = (texto: RegExp) => [...el.querySelectorAll("button")].find((b) => texto.test(b.textContent ?? "")) as HTMLButtonElement | undefined;
const mostrar = () => act(async () => botao(/mostrar minha frase/i)!.click());

it("renderizar não gera a frase: só o botão", () => {
  montar();
  expect(gerarFraseInicial).not.toHaveBeenCalled();
  expect(botao(/mostrar minha frase/i)).toBeDefined();
  expect(el.querySelectorAll("li")).toHaveLength(0);
});

it("no clique: mostra as 6 palavras, Seguir e a oferta da digital", async () => {
  gerarFraseInicial.mockResolvedValue({ frase: FRASE });
  montar();
  await mostrar();
  expect(gerarFraseInicial).toHaveBeenCalledTimes(1);
  expect(el.querySelectorAll("li")).toHaveLength(6);
  expect(el.textContent).toContain("aparecem só desta vez");
  expect(el.textContent).toContain("oferta-digital");
  act(() => (el.querySelector("input[type=checkbox]") as HTMLInputElement).click());
  await act(async () => botao(/seguir/i)!.click());
  expect(replace).toHaveBeenCalledWith("/rito/nascimento");
});

it("já tinha frase: aviso de Minha conta e Seguir, sem dizer que aparece só desta vez", async () => {
  gerarFraseInicial.mockResolvedValue({ jaTem: true });
  montar();
  await mostrar();
  expect(el.textContent).toContain("Sua frase já foi gerada, e ela só aparece uma vez. Se não anotou, gere outra em Minha conta.");
  expect(el.textContent).not.toContain("desta vez");
  expect(el.textContent).not.toContain("oferta-digital");
  act(() => botao(/seguir/i)!.click());
  expect(replace).toHaveBeenCalledWith("/rito/nascimento");
});

it("falha ao gravar ({}): aviso para gerar em Minha conta e Seguir", async () => {
  gerarFraseInicial.mockResolvedValue({});
  montar();
  await mostrar();
  expect(el.textContent).toContain("Não consegui gerar sua frase agora: gere em Minha conta.");
  expect(botao(/seguir/i)).toBeDefined();
});

it("rito já completo ou sem codinome: vai para Minha conta", async () => {
  gerarFraseInicial.mockResolvedValue({ irParaConta: true });
  montar();
  await mostrar();
  expect(replace).toHaveBeenCalledWith("/conta#frase");
});

it("ação lança (rede caiu): erro de conexão e o botão volta para tentar de novo", async () => {
  gerarFraseInicial.mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValueOnce({ frase: FRASE });
  montar();
  await mostrar();
  expect(el.querySelector("[role=alert]")?.textContent).toBe("Não consegui falar com a Escola agora. Tente de novo.");
  expect(botao(/mostrar minha frase/i)?.disabled).toBe(false);
  await mostrar();
  expect(el.querySelectorAll("li")).toHaveLength(6);
});
