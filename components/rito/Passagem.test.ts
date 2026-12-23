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

it("não se pula: sem botão, e Esc não faz nada", () => {
  const fim = vi.fn();
  t = abrirTela(h(Passagem, { aoTerminar: fim }), { calmo: false });
  expect(document.querySelector("[role=dialog] button")).toBeNull();
  act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
  expect(fim).not.toHaveBeenCalled();
  for (let i = 0; i < 4; i++) act(() => vi.advanceTimersByTime(5000));
  expect(fim).toHaveBeenCalledTimes(1);
});
