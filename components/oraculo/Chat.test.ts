// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Chat } from "./Chat";

vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));
vi.mock("./Olho", () => ({ Olho: () => null }));
vi.mock("./MarkdownOraculo", () => ({ MarkdownOraculo: ({ texto }: { texto: string }) => createElement("div", null, texto) }));
vi.mock("./Resposta", () => ({ Resposta: ({ camadas }: { camadas: { antiga: string } }) => createElement("div", null, camadas.antiga) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let el: HTMLDivElement;
beforeEach(() => { el = document.createElement("div"); document.body.appendChild(el); root = createRoot(el); });
afterEach(() => { act(() => root.unmount()); el.remove(); vi.unstubAllGlobals(); });

describe("conversa com o Oráculo", () => {
  it("tranca o campo durante a resposta e abre o compositor abaixo da conversa", async () => {
    let responder!: (value: Response) => void;
    const pedido = new Promise<Response>((resolve) => { responder = resolve; });
    vi.stubGlobal("fetch", vi.fn(() => pedido));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "Qual é o caminho?" })));
    const form = el.querySelector("form")!;
    act(() => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(el.querySelector("textarea")).toBeNull();
    expect(el.querySelector('[role="progressbar"]')).not.toBeNull();
    expect(el.textContent).toContain("O Oráculo está pensando");
    const events = [{ tipo: "inicio", threadId: "123e4567-e89b-12d3-a456-426614174000", restantes: null }, { tipo: "fim", texto: "Siga com calma.", camadas: { antiga: "Siga com calma.", recente: "", pessoal: "" }, links: [], recusou: false }];
    const body = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(events.map((e) => JSON.stringify(e)).join("\n") + "\n")); controller.close(); } });
    await act(async () => { responder(new Response(body, { status: 200 })); await pedido; });
    expect(el.querySelector('[role="progressbar"]')).toBeNull();
    expect(el.querySelector(".oraculo-pergaminho")?.textContent).toContain("Siga com calma.");
    expect(el.querySelector("textarea")?.placeholder).toBe("Continue sua conversa…");
    expect(el.querySelector("ol")!.compareDocumentPosition(el.querySelector("form")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(el.querySelector('a[href="/oraculo/perguntar"]')).not.toBeNull();
  });

  it("restaura a pergunta quando a resposta falha", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ erro: "Tente novamente." }), { status: 503 })));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "Uma pergunta" })));
    await act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await Promise.resolve(); });
    expect(el.querySelector("textarea")?.value).toBe("Uma pergunta");
    expect(el.textContent).toContain("Tente novamente.");
  });
});
