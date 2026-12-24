// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Chat } from "./Chat";

vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/oraculo" }));
vi.mock("./Portal", () => ({ Portal: ({ pensando }: { pensando?: boolean }) => createElement("i", { className: "portal", "data-pensando": String(!!pensando) }) }));
vi.mock("./MarkdownOraculo", async (original) => ({ ...(await original<typeof import("./MarkdownOraculo")>()), MarkdownOraculo: ({ texto }: { texto: string }) => createElement("div", null, texto) }));
vi.mock("./Resposta", () => ({ Resposta: ({ camadas }: { camadas: { pessoal: string } }) => createElement("div", null, camadas.pessoal) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let el: HTMLDivElement;
beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); window.matchMedia = (() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as never; el = document.createElement("div"); document.body.appendChild(el); root = createRoot(el); });
afterEach(() => { act(() => root.unmount()); el.remove(); vi.unstubAllGlobals(); });

function respostaNdjson(eventos: object[]) {
  const body = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(eventos.map((e) => JSON.stringify(e)).join("\n") + "\n")); c.close(); } });
  return new Response(body, { status: 200 });
}

const ID = "123e4567-e89b-12d3-a456-426614174000";

describe("conversa com o Oráculo", () => {
  it("tranca o campo durante a resposta e abre o compositor abaixo da conversa", async () => {
    let responder!: (value: Response) => void;
    const pedido = new Promise<Response>((resolve) => { responder = resolve; });
    vi.stubGlobal("fetch", vi.fn(() => pedido));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "Qual é o caminho?" })));
    const form = el.querySelector("form")!;
    act(() => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(el.querySelector("textarea")!.readOnly).toBe(true);
    expect(el.querySelector<HTMLButtonElement>('button[aria-label="Enviar"]')!.disabled).toBe(true);
    expect(el.querySelectorAll(".portal")).toHaveLength(1);
    expect(el.querySelector(".oraculo-medio .portal")?.getAttribute("data-pensando")).toBe("true");
    expect(el.textContent).toContain("Anúbis está pensando");
    const events = [{ tipo: "inicio", threadId: "123e4567-e89b-12d3-a456-426614174000", restantes: null }, { tipo: "fim", texto: "Siga com calma.", camadas: { antiga: "Siga com calma.", recente: "", pessoal: "" }, links: [], recusou: false }];
    const body = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(events.map((e) => JSON.stringify(e)).join("\n") + "\n")); controller.close(); } });
    await act(async () => { responder(new Response(body, { status: 200 })); await pedido; });
    expect(el.querySelector(".oraculo-pequeno .portal")?.getAttribute("data-pensando")).toBe("false");
    expect(el.querySelector(".oraculo-pergaminho")?.textContent).toContain("Siga com calma.");
    expect(el.querySelector("textarea")?.placeholder).toBe("Responda ou pergunte…");
    expect(el.querySelector("ol")!.compareDocumentPosition(el.querySelector("form")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(el.querySelector('a[href="/oraculo/perguntar"]')).not.toBeNull();
  });

  it("abre com a pergunta de Anúbis e mostra a fala dele enquanto ela chega", async () => {
    let c!: ReadableStreamDefaultController<Uint8Array>;
    const envia = (o: object) => c.enqueue(new TextEncoder().encode(`${JSON.stringify(o)}\n`));
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new ReadableStream({ start(x) { c = x; } }), { status: 200 })));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "O medo", abertura: { pergunta: "O que pesa?", conversa: ID } })));
    expect(el.textContent).toContain("Da última vez, eu te perguntei:O que pesa?");
    expect(el.querySelector(`a[href="/oraculo/${ID}"]`)).not.toBeNull();
    await act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await Promise.resolve(); });
    await act(async () => { envia({ tipo: "inicio", threadId: ID, restantes: null }); envia({ tipo: "texto", t: "O rio, diz [o estudo](https://doi.org/x), passa. [[anu" }); await new Promise((r) => setTimeout(r, 20)); });
    expect(el.textContent).toContain("Anúbis está falando");
    expect(el.querySelector(".oraculo-pergaminho")!.textContent!.trim()).toBe("O rio, diz o estudo, passa.");
    await act(async () => { envia({ tipo: "fim", texto: "O rio passa. O que fica?", camadas: { antiga: "O rio passa. O que fica?", recente: "", pessoal: "" }, links: [], recusou: false }); c.close(); await new Promise((r) => setTimeout(r, 20)); });
    expect(el.querySelectorAll(".oraculo-pergaminho")).toHaveLength(1);
    expect(el.textContent).toContain("O que fica?");
  });

  it("a espera conta o que ele está fazendo, e a pergunta final sai do pergaminho", async () => {
    let c!: ReadableStreamDefaultController<Uint8Array>;
    const envia = async (o: object) => act(async () => { c.enqueue(new TextEncoder().encode(`${JSON.stringify(o)}\n`)); await new Promise((r) => setTimeout(r, 20)); });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new ReadableStream({ start(x) { c = x; } }), { status: 200 })));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: { anubis: "Anúbis" }, restantes: null, perguntaInicial: "O medo" })));
    await act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await Promise.resolve(); });
    await envia({ tipo: "status", t: "Ouvindo os antigos" });
    await envia({ tipo: "status", t: "Lendo um estudo de 2009" });
    expect(el.querySelector(".oraculo-agora")!.textContent).toBe("Lendo um estudo de 2009");
    expect(el.querySelector(".oraculo-antes")!.textContent).toBe("Ouvindo os antigos");
    await envia({ tipo: "fim", texto: "Leia [[anubis]] e [Silva](https://doi.org/x). O que o medo guarda?", links: ["https://doi.org/x"], recusou: false });
    await act(async () => { c.close(); await new Promise((r) => setTimeout(r, 20)); });
    expect(el.querySelector(".oraculo-final-viva")!.textContent).toBe("O que o medo guarda?");
    expect(el.querySelector(".oraculo-pergaminho")!.textContent).not.toContain("O que o medo guarda?");
    expect([...el.querySelectorAll(".oraculo-fonte")].map((f) => f.textContent)).toEqual(["AnúbisBiblioteca da Escola", "Silvadoi.org"]);
    expect(el.querySelector("textarea")?.placeholder).toBe("Responda a Anúbis…");
  });

  it("restaura a pergunta quando a resposta falha", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ erro: "Tente novamente." }), { status: 503 })));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "Uma pergunta" })));
    await act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await Promise.resolve(); });
    expect(el.querySelector("textarea")?.value).toBe("Uma pergunta");
    expect(el.textContent).toContain("Tente novamente.");
  });

  it("envia o fuso do navegador junto com a pergunta", async () => {
    const fetch = vi.fn(async () => respostaNdjson([{ tipo: "inicio", threadId: ID, restantes: null }, { tipo: "fim", texto: "Ok.", camadas: { antiga: "Ok.", recente: "", pessoal: "" }, links: [], recusou: false }]));
    vi.stubGlobal("fetch", fetch);
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "Uma pergunta" })));
    await act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    const corpo = JSON.parse((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body as string) as { fuso: string };
    expect(corpo.fuso).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it("mostra o selo da ação com o link, abaixo da resposta", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respostaNdjson([
      { tipo: "inicio", threadId: ID, restantes: null },
      { tipo: "acao", nome: "guardar_no_caderno", rotulo: "Guardado no seu caderno", href: "/selo/caderno" },
      { tipo: "fim", texto: "Guardei.", camadas: { antiga: "Guardei.", recente: "", pessoal: "" }, links: [], recusou: false },
    ])));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "Guarde isso no meu caderno" })));
    await act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    const link = el.querySelector<HTMLAnchorElement>('li a[href="/selo/caderno"]');
    expect(link?.textContent).toBe("abrir");
    expect(link?.closest("li")?.textContent).toContain("Guardado no seu caderno");
  });

  it("mostra os selos guardados ao recarregar a conversa", () => {
    const trocas = [{ pergunta: "Anote na carta", texto: "Anotei.", links: [], selos: [{ rotulo: "Anotado na carta de hoje", href: "/ritual/diario" }] }];
    act(() => root.render(createElement(Chat, { threadId: ID, trocas, verbetes: {}, restantes: null })));
    expect(el.querySelector('a[href="/ritual/diario"]')?.closest("li")?.textContent).toContain("Anotado na carta de hoje · abrir");
  });

  it("erro depois de uma ação mantém a troca com o selo e não devolve a pergunta", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => respostaNdjson([
      { tipo: "inicio", threadId: ID, restantes: null },
      { tipo: "acao", nome: "guardar_no_caderno", rotulo: "Guardado no seu caderno", href: "/selo/caderno" },
      { tipo: "erro", mensagem: "O Oráculo não conseguiu responder agora. Tente de novo." },
    ])));
    act(() => root.render(createElement(Chat, { trocas: [], verbetes: {}, restantes: null, perguntaInicial: "Guarde isso" })));
    await act(async () => { el.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    expect(el.textContent).toContain("A resposta foi interrompida.");
    expect(el.querySelector('a[href="/selo/caderno"]')).not.toBeNull();
    expect(el.textContent).toContain("O Oráculo não conseguiu responder agora.");
    expect(el.querySelector("textarea")?.value).toBe("");
  });
});
