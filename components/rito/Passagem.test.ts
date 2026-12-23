// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";
import { DURACAO_OLHAR } from "./Despertar";
import { Passagem } from "./Passagem";

let t: ReturnType<typeof abrirTela>;
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  t.fechar();
  vi.useRealTimers();
});
const naTela = (nome: string) => document.querySelector(`[role=dialog][aria-label="${nome}"]`);

it("primeiro o olhar de Anúbis, depois a abertura do rito, e só então segue", () => {
  const fim = vi.fn();
  t = abrirTela(h(Passagem, { aoTerminar: fim }), { calmo: false });
  expect(naTela("Anúbis olha para você")).not.toBeNull();
  // A imagem não carrega no jsdom: a cena começa mesmo assim, para ninguém ficar preso.
  act(() => vi.advanceTimersByTime(1200));
  expect(naTela("Anúbis olha para você")).not.toBeNull();
  act(() => vi.advanceTimersByTime(DURACAO_OLHAR));
  expect(naTela("Anúbis olha para você")).toBeNull();
  // Sem canvas (jsdom), a abertura termina sozinha.
  act(() => vi.advanceTimersByTime(10));
  expect(fim).toHaveBeenCalledTimes(1);
});

it("Pular e Esc levam direto ao fim, uma vez só", () => {
  const fim = vi.fn();
  t = abrirTela(h(Passagem, { aoTerminar: fim }), { calmo: false });
  act(() => document.querySelector<HTMLButtonElement>("[role=dialog] button")!.click());
  act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
  act(() => vi.advanceTimersByTime(20000));
  expect(fim).toHaveBeenCalledTimes(1);
});
