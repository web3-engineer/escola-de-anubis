// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Declaracao } from "@/lib/balanca/declaracoes";
import type { Pesagem } from "@/lib/balanca/acoes";
import { DateTime } from "luxon";
import { diaLocal } from "@/lib/ritual/dia";

const gravarPesagem = vi.fn();
vi.mock("@/lib/balanca/acoes", () => ({ gravarPesagem: (...a: unknown[]) => gravarPesagem(...a) }));
vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));
import { Balanca } from "./Balanca";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;
const hoje = diaLocal(new Date(), fuso);
const decl = (n: number): Declaracao => ({ n, juiz: `Juiz${n}`, lugar: `Lugar${n}`, invocacao: `Ó Juiz${n}, que vens de Lugar${n},`, original: "x", texto: `Texto ${n}.` });
const trio = [decl(1), decl(2), decl(3)];
const proximo = [decl(4), decl(5), decl(6)];
const pesagem = (over: Partial<Pesagem> = {}): Pesagem => ({
  id: "123e4567-e89b-12d3-a456-426614174000", dia: hoje, ciclo_pos: 0,
  respostas: [{ n: 1, peso: "leve", linha: null }, { n: 2, peso: "pesa", linha: "uma linha" }, { n: 3, peso: "leve", linha: null }],
  leitura: null, leituras_no_dia: 0, ...over,
});

let root: Root;
let el: HTMLDivElement;
beforeEach(() => { gravarPesagem.mockReset(); el = document.createElement("div"); document.body.appendChild(el); root = createRoot(el); });
afterEach(() => { act(() => root.unmount()); el.remove(); vi.unstubAllGlobals(); });

const render = (props: { ultima: Pesagem | null; criadaEm?: string | null }) =>
  act(() => root.render(createElement(Balanca, { ultima: props.ultima, ultimaCriadaEm: props.criadaEm ?? null, trioUltima: props.ultima ? trio : null, trioProxima: proximo })));
const botao = () => [...el.querySelectorAll("button")].find((b) => b.textContent === "Pôr na balança")!;
const marcar = (n: number, valor: "leve" | "pesa") => act(() => { (el.querySelector(`input[name="peso-${n}"][value="${valor}"]`) as HTMLInputElement).click(); });
const ndjson = (eventos: object[]) => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode(eventos.map((e) => JSON.stringify(e)).join("\n") + "\n")); c.close(); } }), { status: 200 });

describe("A Balança", () => {
  it("mostra o trio da próxima pesagem, com a invocação e o texto, e deixa o botão desligado até as 3 respostas", () => {
    render({ ultima: null });
    expect(el.textContent).toContain("Ó Juiz4, que vens de Lugar4,");
    expect(el.textContent).toContain("Texto 4.");
    expect(el.textContent).toContain("declarações 4 a 6");
    expect(el.querySelectorAll('input[type="radio"]').length).toBe(6);
    expect(botao().disabled).toBe(true);
    marcar(4, "leve"); marcar(5, "pesa");
    expect(botao().disabled).toBe(true);
    marcar(6, "leve");
    expect(botao().disabled).toBe(false);
  });

  it("grava com o dia e o fuso do aparelho e abre o stream da leitura", async () => {
    gravarPesagem.mockResolvedValue({ ok: true, pesagem: pesagem({ ciclo_pos: 1, respostas: [{ n: 4, peso: "leve", linha: null }, { n: 5, peso: "pesa", linha: null }, { n: 6, peso: "leve", linha: null }] }) });
    const fetchMock = vi.fn(async () => ndjson([{ tipo: "texto", t: "Anúbis " }, { tipo: "texto", t: "fala." }, { tipo: "fim", texto: "Anúbis fala.", restantes: 2, recusou: false }]));
    vi.stubGlobal("fetch", fetchMock);
    render({ ultima: null });
    marcar(4, "leve"); marcar(5, "pesa"); marcar(6, "leve");
    await act(async () => { botao().click(); await Promise.resolve(); });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(gravarPesagem).toHaveBeenCalledWith(hoje, fuso, [{ n: 4, peso: "leve", linha: null }, { n: 5, peso: "pesa", linha: null }, { n: 6, peso: "leve", linha: null }]);
    expect(fetchMock).toHaveBeenCalledWith("/api/balanca/leitura", expect.objectContaining({ method: "POST", body: JSON.stringify({ pesagemId: "123e4567-e89b-12d3-a456-426614174000" }) }));
    expect(el.textContent).toContain("Anúbis fala.");
    expect(el.textContent).toContain("Pesou uma declaração.");
    expect(botao()).toBeDefined(); // continua editável
  });

  it("com leituras esgotadas mostra o aviso e não chama a rota", async () => {
    const p = pesagem({ leituras_no_dia: 3, leitura: "Leitura antiga." });
    gravarPesagem.mockResolvedValue({ ok: true, pesagem: p });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render({ ultima: p });
    expect(el.textContent).toContain("Leitura antiga.");
    expect(el.textContent).toContain("Anúbis já leu seu coração três vezes hoje.");
    await act(async () => { botao().click(); await Promise.resolve(); });
    expect(gravarPesagem).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mostra a mensagem de erro do stream como veio", async () => {
    gravarPesagem.mockResolvedValue({ ok: true, pesagem: pesagem() });
    vi.stubGlobal("fetch", vi.fn(async () => ndjson([{ tipo: "erro", mensagem: "Anúbis ainda não foi desperto", restantes: 3 }])));
    render({ ultima: pesagem() });
    await act(async () => { botao().click(); await Promise.resolve(); });
    await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
    expect(el.textContent).toContain("Anúbis ainda não foi desperto");
  });

  it("última pesagem de ontem com menos de 12 horas: mostra quando a balança reabre, sem formulário", () => {
    const ontem = DateTime.now().setZone(fuso).minus({ days: 1 }).toISODate()!;
    const criada = Date.now() - 3600 * 1000;
    render({ ultima: pesagem({ dia: ontem }), criadaEm: new Date(criada).toISOString() });
    const hora = DateTime.fromMillis(criada + 12 * 3600 * 1000, { zone: fuso }).toFormat("HH:mm");
    expect(hora).toMatch(/^\d{2}:\d{2}$/);
    expect(el.textContent).toContain(`A próxima pesagem abre às ${hora}.`);
    expect(el.querySelector('a[href="/balanca/historico"]')).not.toBeNull();
    expect(el.querySelector("form")).toBeNull();
    expect(el.querySelectorAll('input[type="radio"]').length).toBe(0);
  });

  it("última pesagem de ontem com mais de 12 horas: a próxima pesagem abre normalmente", () => {
    const ontem = DateTime.now().setZone(fuso).minus({ days: 1 }).toISODate()!;
    render({ ultima: pesagem({ dia: ontem }), criadaEm: new Date(Date.now() - 13 * 3600 * 1000).toISOString() });
    expect(el.textContent).not.toContain("A próxima pesagem abre");
    expect(el.textContent).toContain("declarações 4 a 6");
    expect(botao()).toBeDefined();
  });

  it("a pesagem de hoje continua corrigível mesmo criada há pouco", () => {
    render({ ultima: pesagem(), criadaEm: new Date().toISOString() });
    expect(el.textContent).not.toContain("A próxima pesagem abre");
    expect(botao()).toBeDefined();
  });

  it("mostra o erro da gravação", async () => {
    gravarPesagem.mockResolvedValue({ ok: false, erro: "Virou o dia." });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render({ ultima: pesagem() });
    await act(async () => { botao().click(); await Promise.resolve(); });
    expect(el.textContent).toContain("Virou o dia.");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
