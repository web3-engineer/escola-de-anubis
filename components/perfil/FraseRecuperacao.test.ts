// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const trocarMinhaFrase = vi.fn();
vi.mock("@/lib/rito/recuperar", () => ({ trocarMinhaFrase: (...a: unknown[]) => trocarMinhaFrase(...a) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

import { FraseRecuperacao } from "./FraseRecuperacao";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function montar(geradaEm?: string) {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(FraseRecuperacao, { geradaEm })));
}
beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});
const campo = () => el.querySelector("input[type=password]") as HTMLInputElement;
const enviar = () => act(async () => { el.querySelector("form")!.requestSubmit(); });
function digitar(v: string) {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  act(() => { set.call(campo(), v); campo().dispatchEvent(new Event("input", { bubbles: true })); });
}

it("diz quando a frase foi gerada, ou que ainda não existe", () => {
  montar();
  expect(el.textContent).toContain("Você ainda não tem uma frase");
  act(() => root.unmount());
  el.remove();
  montar("2026-11-30T12:00:00Z");
  expect(el.textContent).toContain("Frase gerada em");
});

it("não chama a ação sem senha", async () => {
  montar();
  await enviar();
  expect(trocarMinhaFrase).not.toHaveBeenCalled();
});

it("com a senha, mostra a frase nova sem botão de seguir e limpa o campo", async () => {
  trocarMinhaFrase.mockResolvedValue({ frase: "um dois tres quatro cinco seis" });
  montar();
  digitar("segredo123");
  await enviar();
  expect(trocarMinhaFrase).toHaveBeenCalledWith("segredo123");
  expect(el.querySelectorAll("ol li")).toHaveLength(6);
  expect(el.textContent).not.toContain("Seguir");
  expect(campo().value).toBe("");
});

it("mostra o erro da ação", async () => {
  trocarMinhaFrase.mockResolvedValue({ erro: "A senha atual não confere." });
  montar();
  digitar("x");
  await enviar();
  expect(el.querySelector("[role=alert]")?.textContent).toBe("A senha atual não confere.");
});
