// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RetomarEstudos } from "@/components/templo/RetomarEstudos";
import { gravarProgresso, listarProgressos } from "@/lib/biblioteca/preferencias";
import { LeitorLivro } from "./LeitorLivro";

vi.mock("@/components/caderno/CadernoProvider", () => ({ useCaderno: () => ({ abrir: () => {} }) }));
vi.mock("./AberturaLivro", () => ({ useAbrirLivro: () => () => {} }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Aviso = (es: { isIntersecting: boolean; target: Element }[]) => void;
let raiz: Root;
let caixa: HTMLDivElement;
let vigias: { avisar: Aviso; alvos: Element[]; o?: { rootMargin?: string } }[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  vigias = [];
  vi.stubGlobal("IntersectionObserver", class {
    alvos: Element[] = [];
    constructor(public avisar: Aviso, public o?: { rootMargin?: string }) { vigias.push(this); }
    observe(e: Element) { this.alvos.push(e); }
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  Element.prototype.scrollIntoView = () => {};
  caixa = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(caixa);
});
afterEach(() => {
  act(() => raiz.unmount());
  caixa.remove();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
/** O elemento entra na tela. */
const ver = (e: Element, sim = true) => act(() => vigias.filter((v) => v.alvos.includes(e)).forEach((v) => v.avisar([{ isIntersecting: sim, target: e }])));
const passar = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

const secoes = ["a", "b", "c", "d"].map((x) => ({ ancora: `t-${x}`, original: "", traducao: "x".repeat(100) }));
const leitor = (p: { ativa?: string | null; ouvindo?: boolean } = {}) =>
  act(() => raiz.render(createElement(LeitorLivro, { obra: "kybalion", cap: 2, secoes, idioma: "pt", notas: {}, livro: { titulo: "K", href: "/" }, faixa: { de: 0.2, ate: 0.6 }, ...p })));
const lugar = () => listarProgressos()[0];

describe("onde a pessoa parou", () => {
  it("guarda o trecho à vista e quanto do livro já foi", () => {
    leitor();
    ver(document.getElementById("t-c")!);
    passar(1100);
    expect(lugar()).toMatchObject({ obra: "kybalion", cap: 2, ancora: "t-c" });
    expect(lugar()!.parte).toBeCloseTo(0.4);
  });
  it("com dois trechos à vista, vale o de cima; o que está atrás da barra do topo não conta", () => {
    leitor();
    ver(document.getElementById("t-b")!);
    ver(document.getElementById("t-c")!);
    passar(1100);
    expect(lugar()).toMatchObject({ ancora: "t-b" });
    ver(document.getElementById("t-b")!, false);
    passar(1100);
    expect(lugar()).toMatchObject({ ancora: "t-c" });
    // A faixa vigiada começa abaixo de onde o link para um trecho o deixa: senão, cada volta recuaria um trecho.
    const faixas = vigias.flatMap((v) => v.o?.rootMargin ?? []).map((m) => m.split(" ").map(parseFloat));
    expect(faixas.length).toBeGreaterThan(0);
    for (const [cima, , baixo] of faixas) {
      expect(cima!).toBeLessThan(0);
      expect(innerHeight + cima! + baixo!).toBeGreaterThanOrEqual(50);
    }
  });
  it("só abrir a página já é estar nela; vindo por um link, no trecho do link", () => {
    leitor();
    passar(1100);
    expect(lugar()).toMatchObject({ cap: 2, ancora: "t-a", parte: 0.2 });
    act(() => raiz.unmount());
    raiz = createRoot(caixa);
    history.replaceState(null, "", "#t-c");
    leitor();
    passar(1100);
    expect(lugar()).toMatchObject({ ancora: "t-c" });
    history.replaceState(null, "", "/");
  });
  it("quem fecha a página logo depois de rolar não perde o lugar", () => {
    leitor();
    ver(document.getElementById("t-b")!);
    act(() => void window.dispatchEvent(new Event("pagehide")));
    expect(lugar()).toMatchObject({ ancora: "t-b" });
  });
  it("chegar ao fim do capítulo conta o capítulo inteiro", () => {
    leitor();
    ver(document.getElementById("t-c")!);
    ver(caixa.querySelector("[data-fim]")!);
    passar(1100);
    expect(lugar()).toMatchObject({ ancora: "t-c", parte: 0.6 });
  });
  it("ouvindo, o lugar é o da voz, mesmo com a tela apagada", () => {
    leitor({ ativa: "t-b", ouvindo: true });
    expect(lugar()).toMatchObject({ ancora: "t-b" });
    leitor({ ativa: "t-d", ouvindo: true });
    ver(document.getElementById("t-c")!);
    passar(1100);
    expect(lugar()).toMatchObject({ ancora: "t-d" });
  });
});

describe("a voz até o fim", () => {
  it("ouvir o capítulo inteiro também conta o capítulo inteiro", () => {
    act(() => raiz.render(createElement(LeitorLivro, { obra: "kybalion", cap: 2, secoes, idioma: "pt", notas: {}, livro: { titulo: "K", href: "/" }, faixa: { de: 0.2, ate: 0.6 }, ativa: "t-d", ouviuTudo: true })));
    expect(lugar()).toMatchObject({ ancora: "t-d", parte: 0.6 });
  });
});

describe("os livros no Templo", () => {
  const obra = (titulo: string) => ({ titulo, capitulos: 10, capa: null, cor: "#333", capaTitulo: false });
  const obras = Object.fromEntries(["um", "dois", "tres", "quatro"].map((o) => [o, obra(o)]));
  const barras = () => [...caixa.querySelectorAll('[role="progressbar"]')].map((b) => [b.getAttribute("aria-label"), b.getAttribute("aria-valuenow")]);
  it("cada livro começado tem a sua barra, com a parte lida; o número fica só nela", () => {
    vi.setSystemTime(1000); gravarProgresso("um", { cap: 3, ancora: "x", parte: 0.42 });
    vi.setSystemTime(2000); gravarProgresso("dois", { cap: 10, ancora: "x", parte: 1 });
    vi.setSystemTime(3000); gravarProgresso("tres", { cap: 1, ancora: "x", parte: 0 });
    act(() => raiz.render(createElement(RetomarEstudos, { obras, verbetes: {}, trabalho: null })));
    expect(barras()).toEqual([["Quanto de tres você já leu", "0"], ["Quanto de dois você já leu", "100"], ["Quanto de um você já leu", "42"]]);
    expect(caixa.textContent).not.toMatch(/Capítulo|%/);
    expect(caixa.querySelector('a[href="/biblioteca/textos/um/3#x"]')).not.toBeNull();
  });
  it("um lugar guardado antes desta mudança ainda mostra a barra, pelos capítulos", () => {
    localStorage.setItem("anubis:progresso:um", JSON.stringify({ cap: 6, ancora: "x", em: 1 }));
    act(() => raiz.render(createElement(RetomarEstudos, { obras, verbetes: {}, trabalho: null })));
    expect(barras()).toEqual([["Quanto de um você já leu", "50"]]);
  });
  it("o livro do trabalho, já começado, mostra a barra no próprio cartão, sem se repetir na lista", () => {
    gravarProgresso("um", { cap: 3, ancora: "x", parte: 0.3 });
    act(() => raiz.render(createElement(RetomarEstudos, { obras, verbetes: {}, trabalho: { titulo: "um", texto: "", href: "/biblioteca/textos/um", estudo: "e", novo: false } })));
    expect(barras()).toEqual([["Quanto de um você já leu", "30"]]);
  });
});
