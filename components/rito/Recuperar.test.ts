// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const recuperarComFrase = vi.fn();
const pedirAjuda = vi.fn();
const entrar = vi.fn();
const sair = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock("@/lib/rito/recuperar", () => ({
  recuperarComFrase: (...a: unknown[]) => recuperarComFrase(...a),
  pedirAjuda: (...a: unknown[]) => pedirAjuda(...a),
}));
vi.mock("@/app/rito/acoes", () => ({ depoisDeEntrar: async () => "/templo" }));
vi.mock("@/lib/supabase/navegador", () => ({ criarClienteNavegador: () => ({ auth: { signInWithPassword: entrar, signOut: sair } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

import { emailInterno } from "@/lib/rito/credencial";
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
beforeEach(() => {
  recuperarComFrase.mockReset();
  pedirAjuda.mockReset();
  entrar.mockReset().mockResolvedValue({ error: null });
  sair.mockReset().mockResolvedValue({ error: null });
  replace.mockReset();
  refresh.mockReset();
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});
const aba = (texto: RegExp) => [...el.querySelectorAll("[role=tab]")].find((b) => texto.test(b.textContent ?? "")) as HTMLButtonElement;
const campo = (nome: string) => el.querySelector(`[name=${nome}]`) as HTMLInputElement | null;
const botao = (texto: RegExp) => [...el.querySelectorAll("button")].find((b) => texto.test(b.textContent ?? "")) as HTMLButtonElement | undefined;
const preencher = (nome: string, valor: string) => {
  const c = campo(nome)!;
  const proto = c instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(c, valor);
    c.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const enviar = async () => {
  await act(async () => {
    el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
};
const preencherFrase = () => {
  preencher("frase", "a b c d e f");
  preencher("senha", "nova-senha-123");
  preencher("repetir", "nova-senha-123");
};
const NOVA = "abrir barco chuva dente esfera farol";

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

it("sucesso: entra no navegador com a senha digitada (as outras sessões o servidor já encerrou), mostra codinome, 6 palavras e Seguir; some as abas", async () => {
  recuperarComFrase.mockResolvedValue({ codinome: "ankh", frase: NOVA });
  montar();
  preencherFrase();
  await enviar();

  expect(entrar).toHaveBeenCalledWith({ email: emailInterno("ankh"), password: "nova-senha-123" });
  expect(sair).not.toHaveBeenCalled();
  expect(el.textContent).toContain("ankh");
  expect(el.querySelectorAll("li")).toHaveLength(6);
  expect(el.textContent).toContain("farol");
  expect(el.querySelector("[role=tablist]")).toBeNull();

  act(() => (el.querySelector("input[type=checkbox]") as HTMLInputElement).click());
  await act(async () => botao(/seguir/i)!.click());
  expect(replace).toHaveBeenCalledWith("/templo");
  expect(refresh).toHaveBeenCalled();
});

it("entrada falha no navegador: ainda mostra a frase e manda Seguir para /rito/entrar", async () => {
  recuperarComFrase.mockResolvedValue({ codinome: "ankh", frase: NOVA });
  entrar.mockResolvedValue({ error: { message: "x" } });
  montar();
  preencherFrase();
  await enviar();

  expect(sair).not.toHaveBeenCalled();
  expect(el.querySelectorAll("li")).toHaveLength(6);
  expect(el.textContent).toContain("Entre com o codinome e a nova senha.");
  act(() => (el.querySelector("input[type=checkbox]") as HTMLInputElement).click());
  await act(async () => botao(/seguir/i)!.click());
  expect(replace).toHaveBeenCalledWith("/rito/entrar");
});

it("erro da ação aparece e o formulário continua", async () => {
  recuperarComFrase.mockResolvedValue({ erro: "Essa frase não abre nenhuma conta." });
  montar();
  preencherFrase();
  await enviar();
  expect(el.querySelector("[role=alert]")?.textContent).toBe("Essa frase não abre nenhuma conta.");
  expect(campo("frase")).not.toBeNull();
  expect(entrar).not.toHaveBeenCalled();
});

it("ação lança (rede caiu): mostra o erro de conexão e o botão volta", async () => {
  recuperarComFrase.mockRejectedValue(new Error("Failed to fetch"));
  montar();
  preencherFrase();
  await enviar();
  expect(el.querySelector("[role=alert]")?.textContent).toBe("Não consegui falar com a Escola agora. Tente de novo.");
  expect(botao(/reabrir a porta/i)?.disabled).toBe(false);
  expect(entrar).not.toHaveBeenCalled();
});

it("frase com números e pontuação: a dica avisa que não atrapalham", () => {
  montar();
  expect(el.textContent).toContain("números, pontuação");
});

it("pedido entregue: mostra a confirmação e some as abas", async () => {
  pedirAjuda.mockResolvedValue({ ok: true });
  montar();
  act(() => aba(/não tenho a frase/i).click());
  preencher("contato", "@ankh");
  await enviar();
  expect(el.textContent).toContain("Pedido entregue. Um guardião vai falar com você pelo contato que deixou.");
  expect(el.querySelector("[role=tablist]")).toBeNull();
});

it("erro do pedido aparece", async () => {
  pedirAjuda.mockResolvedValue({ erro: "Muitos pedidos por hoje. Tente de novo amanhã." });
  montar();
  act(() => aba(/não tenho a frase/i).click());
  preencher("contato", "@ankh");
  await enviar();
  expect(el.querySelector("[role=alert]")?.textContent).toContain("Muitos pedidos");
});

it("pedido lança (rede caiu): mostra o erro de conexão e o botão volta", async () => {
  pedirAjuda.mockRejectedValue(new Error("Failed to fetch"));
  montar();
  act(() => aba(/não tenho a frase/i).click());
  preencher("contato", "@ankh");
  await enviar();
  expect(el.querySelector("[role=alert]")?.textContent).toBe("Não consegui falar com a Escola agora. Tente de novo.");
  expect(botao(/pedir ajuda/i)?.disabled).toBe(false);
});
