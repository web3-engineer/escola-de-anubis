// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const entrarComDigital = vi.fn();
const replace = vi.fn();
const destino = vi.fn();
vi.mock("@/app/rito/acoes", () => ({ depoisDeEntrar: () => destino() }));
vi.mock("@/lib/supabase/navegador", () => ({ criarClienteNavegador: () => ({ auth: { signInWithPasskey: entrarComDigital } }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, prefetch: vi.fn(), refresh: vi.fn() }) }));

import { BotaoDigital } from "./BotaoDigital";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function montar() {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(BotaoDigital)));
}
beforeEach(() => {
  vi.clearAllMocks();
  destino.mockResolvedValue("/templo");
  // Menos movimento: a animação não roda no jsdom, e a pessoa segue direto.
  window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  vi.stubEnv("NEXT_PUBLIC_PASSKEY", "1");
  vi.stubGlobal("PublicKeyCredential", class {});
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const botao = () => el.querySelector("button") as HTMLButtonElement | null;

it("não renderiza nada quando a digital não está disponível", () => {
  vi.unstubAllGlobals();
  vi.stubGlobal("PublicKeyCredential", undefined);
  montar();
  expect(el.innerHTML).toBe("");
});

it("cancelar o pedido do sistema não mostra erro", async () => {
  entrarComDigital.mockResolvedValue({ data: null, error: { name: "NotAllowedError" } });
  montar();
  await act(async () => botao()!.click());
  expect(el.querySelector("[role=alert]")).toBeNull();
  expect(botao()!.disabled).toBe(false);
  expect(replace).not.toHaveBeenCalled();
});

it("outro erro mostra a mensagem e não trava", async () => {
  entrarComDigital.mockResolvedValue({ data: null, error: { message: "x" } });
  montar();
  await act(async () => botao()!.click());
  expect(el.querySelector("[role=alert]")?.textContent).toBe("Não consegui entrar com a digital. Use o nome e a senha.");
  expect(botao()!.disabled).toBe(false);
});

it("entra e segue para o destino", async () => {
  entrarComDigital.mockResolvedValue({ data: { session: {} }, error: null });
  montar();
  await act(async () => botao()!.click());
  expect(replace).toHaveBeenCalledWith("/templo");
});

it("se a resposta do destino se perder, segue para a página inicial, que sabe para onde mandar", async () => {
  entrarComDigital.mockResolvedValue({ data: { session: {} }, error: null });
  destino.mockRejectedValue(new Error("rede"));
  montar();
  await act(async () => botao()!.click());
  expect(replace).toHaveBeenCalledWith("/");
});

it("se o servidor não reconhecer a sessão, a tela volta com o motivo e dá para tentar de novo", async () => {
  entrarComDigital.mockResolvedValue({ data: { session: {} }, error: null });
  destino.mockResolvedValue("/rito/entrar");
  montar();
  await act(async () => botao()!.click());
  expect(replace).not.toHaveBeenCalled();
  expect(el.querySelector("[role=alert]")?.textContent).toBe("Não consegui abrir a sua sessão agora. Tente de novo.");
  expect(botao()!.disabled).toBe(false);
});
