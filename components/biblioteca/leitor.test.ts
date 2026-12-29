// @vitest-environment jsdom
import { act, createElement, useImperativeHandle, forwardRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BarraVoz } from "./BarraVoz";
import { ControleLetra } from "./ControleLetra";
import { useNarracao } from "./useNarracao";

vi.mock("@/components/ressonancia/TocadorDaTerra", () => ({ TerraNaLeitura: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let raiz: Root;
let caixa: HTMLDivElement;
beforeEach(() => {
  caixa = document.createElement("div");
  document.body.appendChild(caixa);
  raiz = createRoot(caixa);
});
afterEach(() => {
  act(() => raiz.unmount());
  caixa.remove();
  localStorage.clear();
  document.documentElement.style.removeProperty("--letra");
  vi.unstubAllGlobals();
});

describe("ControleLetra", () => {
  it("ao montar (navegação dentro do app) aplica o tamanho guardado", () => {
    localStorage.setItem("anubis:letra", "4");
    act(() => raiz.render(createElement(ControleLetra)));
    expect(document.documentElement.style.getPropertyValue("--letra")).toBe("26px");
  });
});

// ── narração ──
type Narracao = ReturnType<typeof useNarracao>;
const Sonda = forwardRef<Narracao>(function Sonda(_, ref) {
  const n = useNarracao("livro", [{ ancora: "I-1", traducao: "Primeiro." }, { ancora: "I-2", traducao: "Segundo." }]);
  useImperativeHandle(ref, () => n, [n]);
  return null;
});

function ambiente(opcoes: { fetchDemora?: number } = {}) {
  const audios: { play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn> }[] = [];
  class AudioFalso {
    src = "";
    playbackRate = 1;
    onended: (() => void) | null = null;
    play = vi.fn(async () => {});
    pause = vi.fn();
    constructor() {
      audios.push(this);
    }
  }
  const fala = { speaking: false, paused: false, pause: vi.fn(), resume: vi.fn(), cancel: vi.fn(), speak: vi.fn() };
  // Firefox: pause() sem fala ativa liga "paused" mesmo assim.
  fala.pause.mockImplementation(() => void (fala.paused = true));
  vi.stubGlobal("Audio", AudioFalso);
  vi.stubGlobal("speechSynthesis", fala);
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: () => {} }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      await new Promise((r) => setTimeout(r, opcoes.fetchDemora ?? 0));
      return new Response(new Uint8Array(10), { status: 200, headers: { "Content-Type": "audio/mpeg" } });
    }),
  );
  return { audios, fala };
}

const espera = (ms: number) => act(() => new Promise((r) => setTimeout(r, ms)));

describe("useNarracao", () => {
  it("pausar e retomar o áudio da Leda toca o áudio de novo (mesmo com speechSynthesis.paused ligado)", async () => {
    const { audios, fala } = ambiente();
    const ref = { current: null as Narracao | null };
    act(() => raiz.render(createElement(Sonda, { ref })));
    await act(async () => void ref.current!.tocar("I-1"));
    await espera(5);
    expect(audios[0]!.play).toHaveBeenCalledTimes(1);
    act(() => ref.current!.pausar());
    expect(audios[0]!.pause).toHaveBeenCalled();
    expect(fala.paused).toBe(false);
    act(() => ref.current!.retomar());
    expect(audios[0]!.play).toHaveBeenCalledTimes(2);
    expect(fala.resume).not.toHaveBeenCalled();
  });

  it("pausar enquanto prepara a voz não deixa o áudio começar depois", async () => {
    const { audios } = ambiente({ fetchDemora: 30 });
    const ref = { current: null as Narracao | null };
    act(() => raiz.render(createElement(Sonda, { ref })));
    act(() => void ref.current!.tocar("I-1"));
    act(() => ref.current!.pausar());
    await espera(60);
    expect(audios.flatMap((a) => a.play.mock.calls)).toHaveLength(0);
    expect(ref.current!.tocando).toBe(false);
    // retomar depois retoma do mesmo parágrafo
    await act(async () => void ref.current!.retomar());
    await espera(60);
    expect(ref.current!.ativa).toBe("I-1");
    expect(audios.flatMap((a) => a.play.mock.calls).length).toBeGreaterThan(0);
  });
});

const Leitor = forwardRef<Narracao>(function Leitor(_, ref) {
  const n = useNarracao("livro", [{ ancora: "I-1", traducao: "Primeiro." }, { ancora: "I-2", traducao: "Segundo." }]);
  useImperativeHandle(ref, () => n, [n]);
  return createElement(BarraVoz, { n, idioma: "pt" });
});
const barra = () => caixa.querySelector('[role="progressbar"]');

describe("barra de preparo da voz", () => {
  it("aparece enquanto a voz é preparada, avança e some quando a voz começa", async () => {
    ambiente({ fetchDemora: 1300 });
    const ref = { current: null as Narracao | null };
    act(() => raiz.render(createElement(Leitor, { ref })));
    expect(barra()).toBeNull();
    act(() => void ref.current!.tocar("I-1"));
    await espera(700);
    const antes = Number(barra()!.getAttribute("aria-valuenow"));
    expect(caixa.textContent).toContain("Preparando a voz");
    await espera(400);
    expect(Number(barra()!.getAttribute("aria-valuenow"))).toBeGreaterThan(antes);
    await espera(1000);
    expect(ref.current!.carregando).toBe(false);
    expect(barra()).toBeNull();
  });
  it("não pisca quando a voz já está gravada, e some se a pessoa pausa", async () => {
    ambiente({ fetchDemora: 50 });
    const ref = { current: null as Narracao | null };
    act(() => raiz.render(createElement(Leitor, { ref })));
    act(() => void ref.current!.tocar("I-1"));
    await espera(30);
    expect(barra()).toBeNull();
    await espera(600);
    expect(barra()).toBeNull();

    ambiente({ fetchDemora: 5000 });
    act(() => void ref.current!.trocarVoz("toth"));
    await espera(700);
    expect(barra()).not.toBeNull();
    act(() => ref.current!.pausar());
    expect(barra()).toBeNull();
  });
  it("o trecho seguinte, pedido antes da hora, já aparece adiantado", async () => {
    ambiente({ fetchDemora: 0 });
    const ref = { current: null as Narracao | null };
    act(() => raiz.render(createElement(Leitor, { ref })));
    await act(async () => void ref.current!.tocar("I-1"));
    ambiente({ fetchDemora: 5000 });
    act(() => void ref.current!.trocarVoz("toth"));
    const desde = ref.current!.preparo!.desde;
    await espera(200);
    act(() => void ref.current!.tocar("I-1"));
    expect(ref.current!.preparo!.desde).toBe(desde);
  });
});
