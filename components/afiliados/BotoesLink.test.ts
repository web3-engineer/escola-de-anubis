// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const gerar = vi.fn();
vi.mock("@/lib/afiliados/links", () => ({ gerarLinkAfiliado: (...a: unknown[]) => gerar(...a) }));

const { BotoesLink } = await import("./BotoesLink");

let el: HTMLDivElement;
let root: Root;
const escrever = vi.fn(async () => {});

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });
  escrever.mockClear();
  gerar.mockReset();
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
  delete (navigator as { share?: unknown }).share;
});

const botao = (texto: string) => [...el.querySelectorAll("button")].find((b) => b.textContent === texto);

describe("BotoesLink", () => {
  it("gera o link no primeiro clique e copia; o segundo clique não gera de novo", async () => {
    gerar.mockResolvedValue({ url: "http://localhost:3100/a/ABCDEFGH/JKLMNPQR" });
    act(() => root.render(createElement(BotoesLink, { produtoId: "p1", nome: "Incenso" })));
    await act(async () => botao("Copiar link")!.click());
    expect(gerar).toHaveBeenCalledWith("p1");
    expect(escrever).toHaveBeenCalledWith("http://localhost:3100/a/ABCDEFGH/JKLMNPQR");
    expect(el.textContent).toContain("Link copiado");
    await act(async () => botao("Link copiado")!.click());
    expect(gerar).toHaveBeenCalledTimes(1);
    expect(escrever).toHaveBeenCalledTimes(2);
  });

  it("erro da ação aparece em alerta", async () => {
    gerar.mockResolvedValue({ erro: "Não foi possível gerar o link agora. Tente de novo em instantes." });
    act(() => root.render(createElement(BotoesLink, { produtoId: "p1", nome: "Incenso" })));
    await act(async () => botao("Copiar link")!.click());
    expect(el.querySelector('[role="alert"]')?.textContent).toBe("Não foi possível gerar o link agora. Tente de novo em instantes.");
    expect(escrever).not.toHaveBeenCalled();
  });

  it("sem compartilhamento do aparelho não mostra Compartilhar", () => {
    act(() => root.render(createElement(BotoesLink, { produtoId: "p1", nome: "Incenso" })));
    expect(botao("Compartilhar")).toBeUndefined();
  });

  it("com compartilhamento do aparelho compartilha o link com o texto", async () => {
    const share = vi.fn(async () => {});
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    gerar.mockResolvedValue({ url: "http://localhost:3100/a/ABCDEFGH/JKLMNPQR" });
    act(() => root.render(createElement(BotoesLink, { produtoId: "p1", nome: "Incenso" })));
    await act(async () => {});
    await act(async () => botao("Compartilhar")!.click());
    expect(share).toHaveBeenCalledWith({ text: "Incenso — recomendado por um membro da Escola de Anúbis.", url: "http://localhost:3100/a/ABCDEFGH/JKLMNPQR" });
  });
});
