// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { diaLocal } from "@/lib/ritual/dia";
import { MENSAGEM_LIMITE } from "@/lib/ritual/limite";
import type { ResultadoRitual } from "./Ritual";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Mesa = Parameters<typeof import("@/components/jogos/JogoTarot").JogoTarot>[0];
const { tirarCartaDoDia, back, jogo } = vi.hoisted(() => ({ tirarCartaDoDia: vi.fn(), back: vi.fn(), jogo: { atual: null as unknown } }));
vi.mock("@/lib/ritual/acoes", () => ({ tirarCartaDoDia }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ back }) }));
// O jogo em Unity fica de fora: só interessa se ele abriu e o que a página faz com o que ele avisa.
vi.mock("@/components/jogos/JogoTarot", () => ({ JogoTarot: (p: Mesa) => { jogo.atual = p; return createElement("i", { "data-jogo": "" }); } }));
vi.mock("@/components/avisos/PedirAvisos", () => ({ PedirAvisos: () => null }));
vi.mock("./Carta", () => ({ Carta: () => null }));
vi.mock("./CartaArte", () => ({ CartaArte: () => null }));
vi.mock("./DuasFaces", () => ({ DuasFaces: ({ significado }: { significado: unknown }) => significado }));
vi.mock("./NotaDiario", () => ({ NotaDiario: () => null }));
vi.mock("./Poeira", () => ({ Poeira: () => null }));
vi.mock("./Baralho", () => ({ Baralho: () => null }));
const { Ritual } = await import("./Ritual");

const hoje = diaLocal(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
const carta = (id: string, titulo: string, feitas: number, dia = hoje) => ({
  tiragem: { id, dia, carta: 1, invertida: false, ceu: {}, nota: null, criado_em: new Date().toISOString() },
  leitura: { carta: { n: 1, titulo, resumo: "", luz: "", sombra: "", pratica: "" }, invertida: false, frases: { lua: "", transito: null } },
  feitas,
}) as unknown as ResultadoRitual;

let el: HTMLElement;
let raiz: Root;
beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  window.history.pushState(null, "", "/ritual?mesa=1");
  el = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(el);
  tirarCartaDoDia.mockReset();
  back.mockClear();
});
afterEach(() => {
  act(() => raiz.unmount());
  el.remove();
});
const montar = (ultima: ResultadoRitual | null, direto = true) => act(() => raiz.render(createElement(Ritual, { direto, ultima, vigilia: { dias: [], inicio: 0 }, temMapa: true, lembreteAtivo: true })));
const mesa = () => (el.querySelector("[data-jogo]") ? (jogo.atual as Mesa) : null);
const botao = (nome: string) => [...el.querySelectorAll("button")].find((b) => b.textContent === nome)!;
const sorteio = (r: ResultadoRitual) => ({ ok: true, ...r });

it("o toque abre direto a mesa, com ou sem carta tirada hoje, até a 12ª", () => {
  for (const ultima of [null, carta("a", "A Torre", 1), carta("a", "A Torre", 11), carta("a", "A Torre", 12, "2020-01-01")]) {
    montar(ultima);
    expect(mesa()).not.toBeNull();
    act(() => raiz.unmount());
    raiz = createRoot(el);
  }
  expect(tirarCartaDoDia).not.toHaveBeenCalled();
});

it("com as 12 usadas mostra o aviso, sem abrir o jogo", () => {
  montar(carta("a", "A Torre", 12));
  expect(mesa()).toBeNull();
  expect(el.textContent).toContain(MENSAGEM_LIMITE);
  expect(botao("Tirar outra carta")).toBeUndefined();
});

it("sem carta hoje, a mesa abre de qualquer entrada; sair sem escolher fica na página, com a porta", () => {
  montar(null, false);
  expect(mesa()).not.toBeNull();
  act(() => mesa()!.onSair());
  expect(back).not.toHaveBeenCalled();
  expect(mesa()).toBeNull();
  act(() => botao("Abrir a mesa").click());
  expect(mesa()).not.toBeNull();
});

it("sem o toque, a carta de hoje continua na página", () => {
  montar(carta("a", "A Torre", 1), false);
  expect(mesa()).toBeNull();
  expect(el.textContent).toContain("Restam 11 cartas hoje.");
});

it("sair sem escolher não gasta abertura e volta para onde a pessoa estava", () => {
  montar(carta("a", "A Torre", 1));
  act(() => mesa()!.onSair());
  expect(back).toHaveBeenCalledOnce();
  expect(tirarCartaDoDia).not.toHaveBeenCalled();
});

it("cada carta escolhida pede um sorteio só, mesmo que a página se atualize no meio", async () => {
  let responder!: (r: unknown) => void;
  tirarCartaDoDia.mockImplementation(() => new Promise((ok) => { responder = ok; }));
  montar(carta("a", "A Torre", 11));
  await act(async () => mesa()!.onCortar("x"));
  await act(async () => mesa()!.onCortar("x"));
  // O servidor já conta a 12ª antes de a resposta chegar: a mesa não pode se fechar.
  montar(carta("b", "O Sol", 12), false);
  expect(mesa()).not.toBeNull();
  await act(async () => responder(sorteio(carta("b", "O Sol", 12))));
  await act(async () => mesa()!.onCortar("x"));
  expect(tirarCartaDoDia).toHaveBeenCalledOnce();
  act(() => mesa()!.onLer());
  expect(el.textContent).toContain("O Sol");
  expect(el.textContent).toContain(MENSAGEM_LIMITE);
});

it("sorteio recusado: o jogo recomeça e nada é sorteado sozinho; dá para voltar à carta anterior", async () => {
  tirarCartaDoDia.mockResolvedValue({ ok: false, erro: MENSAGEM_LIMITE });
  montar(carta("a", "A Torre", 11));
  await act(async () => mesa()!.onCortar("x"));
  expect(mesa()!.falhas).toBe(1);
  expect(mesa()!.erro).toBe(MENSAGEM_LIMITE);
  expect(tirarCartaDoDia).toHaveBeenCalledOnce();
  act(() => botao("Voltar à carta anterior").click());
  expect(mesa()).toBeNull();
  expect(el.textContent).toContain("A Torre");
});

it("tirar outra carta abre a mesa na hora; sair sem escolher devolve a carta de antes, e não o Templo", async () => {
  tirarCartaDoDia.mockResolvedValue(sorteio(carta("b", "O Sol", 2)));
  montar(carta("a", "A Torre", 1));
  await act(async () => mesa()!.onCortar("x"));
  act(() => mesa()!.onLer());
  act(() => botao("Tirar outra carta").click());
  expect(mesa()).not.toBeNull();
  act(() => mesa()!.onSair());
  expect(back).not.toHaveBeenCalled();
  expect(mesa()).toBeNull();
  expect(botao("Abrir a mesa")).toBeUndefined();
  expect(el.textContent).toContain("O Sol");
  expect(tirarCartaDoDia).toHaveBeenCalledOnce();
});
