// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { capitulo } from "@/lib/desperto/capitulos";
import { roteiroDoSelo } from "@/lib/ceu/roteiroDoSelo";
import { pedirRevelacao } from "@/lib/rito/revelar";
import { montarRevelacoes } from "@/lib/rito/revelacoes";
import { abrirTela } from "@/test/tela";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
const voo = { ir: vi.fn(), parar: vi.fn(), o: {} as { aoPousar: (i: number) => void; aoFim: () => void } };
vi.mock("@/lib/ceu/viagem", () => ({ iniciarViagem: (o: typeof voo.o) => Object.assign(voo, { o }) }));
import { Revelacao } from "./Revelacao";
import { SOME } from "./ViagemDoSelo";

const mapa = calcularMapa({ data: "1990-03-02", hora: "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
const revelacoes = montarRevelacoes(mapa, capitulo(3), { signo: () => null, nodo: () => null, raio: () => null });
const viagem = roteiroDoSelo(mapa, revelacoes, 3);
let t: ReturnType<typeof abrirTela>;
beforeEach(() => {
  voo.ir.mockClear();
  voo.parar.mockClear();
});
afterEach(() => {
  t.fechar();
  vi.useRealTimers();
});
const acesos = () => t.el.querySelectorAll('g.tracos-giro path[data-aceso="1"]').length;

it("nada do mapa aparece antes da hora: um momento por toque e, no fim, o Selo inteiro", async () => {
  t = abrirTela(h(Revelacao, { nome: "Centelha", mapa, revelacoes, viagem, proximo: { href: "/rito/frase", rotulo: "Guardar a minha chave" } }));
  for (const r of revelacoes) expect(t.el.textContent).not.toContain(r.valor);
  let antes = acesos();
  await t.tocar(/^Revelar$/);
  for (const [i, r] of revelacoes.entries()) {
    expect(t.titulo()).toBe(r.valor);
    expect(acesos()).toBeGreaterThanOrEqual(antes);
    antes = acesos();
    if (revelacoes[i + 1]) expect(t.el.textContent).not.toContain(revelacoes[i + 1]!.rotulo);
    await t.tocar(i === revelacoes.length - 1 ? /Ver o meu Selo/ : /Revelar o próximo/);
  }
  expect(t.el.querySelectorAll("li")).toHaveLength(6);
  expect(t.el.querySelector("svg.tracos")?.getAttribute("data-fechada")).toBe("1");
  await t.tocar(/Guardar a minha chave/);
  expect(push).toHaveBeenCalledWith("/rito/frase");
});

const inteiro = () => t.el.querySelector("svg.tracos")?.getAttribute("data-fechada");
const cena = () => document.querySelector('[role=dialog][aria-label="A revelação do seu Selo"]');
const tocarNaCena = (r: RegExp) => act(async () => [...cena()!.querySelectorAll("button")].find((b) => r.test(b.textContent!))!.click());
const abrir = async () => {
  await act(async () => {
    t = abrirTela(h("main", null, h(Revelacao, { nome: "Centelha", mapa, revelacoes, viagem, proximo: { href: "/rito/frase", rotulo: "Guardar a minha chave" } })), { calmo: false });
    await vi.dynamicImportSettled();
  });
};

it("a pessoa confirma e a viagem mostra uma parte por vez: nada se diz antes de a câmera chegar, e só o toque leva à seguinte", async () => {
  await abrir();
  expect(cena()).toBeNull();
  await t.tocar(/^Revelar$/);
  await act(async () => vi.dynamicImportSettled());
  vi.useFakeTimers();
  for (const [i, r] of revelacoes.entries()) {
    expect(cena()!.textContent).not.toContain(r.valor);
    act(() => voo.o.aoPousar(i));
    expect(cena()!.querySelector("h1")!.textContent).toBe(r.valor);
    await tocarNaCena(/Revelar o próximo|Ver o meu Selo/);
    expect(voo.ir).toHaveBeenLastCalledWith(i + 1);
    act(() => vi.advanceTimersByTime(SOME));
  }
  expect(cena()!.textContent).toContain("Centelha, eis o seu Selo");
  act(() => voo.o.aoFim());
  expect(cena()!.getAttribute("data-saindo")).toBe("true");
  act(() => vi.advanceTimersByTime(1500));
  expect(cena()).toBeNull();
  expect(voo.parar).toHaveBeenCalled();
  expect(inteiro()).toBe("1");
});
it("quem acabou de confirmar nas perguntas entra direto na viagem, que não se pula", async () => {
  pedirRevelacao();
  await abrir();
  expect(cena()).not.toBeNull();
  await act(async () => vi.dynamicImportSettled());
  act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
  expect(cena()!.textContent).not.toMatch(/Pular/);
  expect(cena()!.getAttribute("data-saindo")).toBe("false");
  expect(t.el.querySelector("main")!.hasAttribute("inert")).toBe(true);
});
