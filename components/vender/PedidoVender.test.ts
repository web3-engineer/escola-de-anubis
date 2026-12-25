// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

const pedir = vi.fn(async (_: unknown, f: FormData) => ({ erro: "Confira o CNPJ da empresa.", valores: Object.fromEntries(["tipo", "nome", "cnpj", "texto"].map((k) => [k, String(f.get(k) ?? "")])) }));
vi.mock("@/lib/vender/acoes", () => ({ pedirParaVender: (e: unknown, f: FormData) => pedir(e, f) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("um erro não desmarca Empresa: o segundo envio continua como empresa", async () => {
  const { PedidoVender } = await import("./PedidoVender");
  const el = document.createElement("div"); document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => root.render(createElement(PedidoVender, { nomeInicial: "Lia" })));
  await act(async () => (el.querySelector('[value="empresa"]') as HTMLInputElement).click());
  const enviar = () => act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await enviar();
  expect(el.textContent).toContain("Confira o CNPJ");
  expect((el.querySelector('[value="empresa"]') as HTMLInputElement).checked).toBe(true);
  await enviar();
  expect(pedir.mock.calls[1]![1].get("tipo")).toBe("empresa");
  act(() => root.unmount()); el.remove();
});
