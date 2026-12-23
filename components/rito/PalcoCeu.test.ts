// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

let caminho = "/";
vi.mock("next/navigation", () => ({ usePathname: () => caminho }));
const cena: { aoParar?: () => void; aoFim?: () => void; parou: number; momento?: unknown } = { parou: 0 };
vi.mock("@/lib/ceu/cena", () => ({
  iniciarCeu: (o: { momento: unknown; aoParar: () => void; aoFim: () => void }) => {
    Object.assign(cena, o);
    return () => cena.parou++;
  },
}));

import { abrirCeu, fecharCeu } from "@/lib/ceu/palco";
import { legendaDoCeu } from "./CeuDoNascimento";
import { PalcoCeu } from "./PalcoCeu";

const momento = { data: "1990-03-12", hora: "21:30", lat: -3.73, lon: -38.52, fuso: "America/Fortaleza" };
const ceu = () => document.querySelector('[role=dialog][aria-label="O céu do seu nascimento"]');
const pagina = () => h("main", null, h("h1", { tabIndex: -1 }, "cartão"), h(PalcoCeu));
let t: ReturnType<typeof abrirTela>;
let visto: ReturnType<typeof vi.fn>;

beforeEach(async () => {
  caminho = window.location.pathname;
  cena.parou = 0;
  visto = vi.fn();
  vi.useFakeTimers();
  t = abrirTela(pagina(), { calmo: false });
  await act(async () => {
    void abrirCeu(momento, "Fortaleza").then(visto as () => void);
    await vi.dynamicImportSettled();
  });
});
afterEach(() => {
  act(() => fecharCeu());
  t.fechar();
  vi.useRealTimers();
});
const seguir = () => {
  caminho = "/rito/perguntas";
  t.remontar(pagina());
};

it("mostra o céu daquele lugar e dia, e o cartão de baixo fica fora de alcance", () => {
  expect(ceu()!.textContent).toContain("O céu de Fortaleza");
  expect(ceu()!.textContent).toContain("12 de março de 1990, às 21:30");
  expect(cena.momento).toEqual(momento);
  expect(t.el.querySelector("main")!.hasAttribute("inert")).toBe(true);
});
it("a próxima etapa chegando antes não corta a cena: ela termina, se despede e devolve a página", async () => {
  seguir();
  act(() => vi.advanceTimersByTime(5000));
  expect(ceu()!.getAttribute("data-saindo")).toBe("false");
  await act(async () => cena.aoFim!());
  expect(visto).toHaveBeenCalledTimes(1);
  expect(ceu()!.getAttribute("data-saindo")).toBe("true");
  expect(t.el.querySelector("main")!.hasAttribute("inert")).toBe(false);
  act(() => vi.advanceTimersByTime(1500));
  expect(ceu()).toBeNull();
  expect(cena.parou).toBe(1);
});
it("se a cena acaba antes do servidor, o céu continua no ar até a próxima etapa", async () => {
  await act(async () => cena.aoFim!());
  act(() => vi.advanceTimersByTime(5000));
  expect(ceu()!.getAttribute("data-saindo")).toBe("false");
  seguir();
  expect(ceu()!.getAttribute("data-saindo")).toBe("true");
});
it("não se pula: sem botão e sem Esc; mas, se o desenho travar, ninguém fica preso", async () => {
  act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
  expect(ceu()!.querySelector("button")).toBeNull();
  expect(visto).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTime(30_000));
  expect(visto).toHaveBeenCalledTimes(1);
});
it("um erro no envio tira o céu e devolve o cartão na hora", () => {
  act(() => fecharCeu());
  expect(ceu()).toBeNull();
  expect(t.el.querySelector("main")!.hasAttribute("inert")).toBe(false);
});
it("sem a hora, a legenda fala da noite, e não inventa um horário", () => {
  expect(legendaDoCeu("1990-03-12", null)).toBe("A noite de 12 de março de 1990");
});
