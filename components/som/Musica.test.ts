// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

let caminho = "/";
vi.mock("next/navigation", () => ({ usePathname: () => caminho }));
const play = vi.fn(() => Promise.resolve());
const pause = vi.fn();

let t: ReturnType<typeof abrirTela>;
let som: typeof import("@/lib/som/musica");
let no: () => ReturnType<typeof h>;
beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  localStorage.clear();
  play.mockClear();
  pause.mockClear();
  HTMLMediaElement.prototype.play = play;
  HTMLMediaElement.prototype.pause = pause;
  som = await import("@/lib/som/musica");
  const { Musica } = await import("./Musica");
  no = () => h("div", null, h("button", null, "Continuar"), h(Musica));
});
afterEach(() => {
  t.fechar();
  vi.useRealTimers();
});
const abrirEm = (c: string) => {
  caminho = c;
  t = abrirTela(no());
};
const irPara = (c: string) => {
  caminho = c;
  t.remontar(no());
};
const botao = () => t.el.querySelector("#som")?.getAttribute("aria-label");

it("a entrada é silenciosa; o clique que abre a conta começa a música, e ela atravessa o rito sem recomeçar", async () => {
  abrirEm("/");
  await t.tocar(/Continuar/);
  expect(play).not.toHaveBeenCalled();
  expect(botao()).toBeUndefined();
  act(() => som.tocarMusica());
  expect(botao()).toBe("Desligar a música");
  irPara("/rito/convite");
  irPara("/rito/nascimento");
  await t.tocar(/Continuar/);
  expect(play).toHaveBeenCalledTimes(1);
  irPara("/templo");
  expect(botao()).toBeUndefined();
  act(() => vi.advanceTimersByTime(2000));
  expect(pause).toHaveBeenCalledTimes(1);
});
it("quem recarrega no meio do rito a ouve no primeiro toque; desligada, ela não volta sozinha", async () => {
  abrirEm("/rito/perguntas");
  expect(botao()).toBe("Ligar a música");
  await t.tocar(/Continuar/);
  expect(play).toHaveBeenCalledTimes(1);
  await act(async () => t.el.querySelector<HTMLElement>("#som")!.click());
  expect(botao()).toBe("Ligar a música");
  await t.tocar(/Continuar/);
  expect(play).toHaveBeenCalledTimes(1);
  await act(async () => t.el.querySelector<HTMLElement>("#som")!.click());
  expect(play).toHaveBeenCalledTimes(2);
});
it("quem já é aluno entra em silêncio", async () => {
  abrirEm("/rito/entrar");
  await t.tocar(/Continuar/);
  expect(play).not.toHaveBeenCalled();
  expect(botao()).toBeUndefined();
});
it("se o navegador recusa, o botão não mente e o toque seguinte tenta de novo", async () => {
  play.mockImplementationOnce(() => Promise.reject(new Error("NotAllowedError")));
  abrirEm("/rito/perguntas");
  await t.tocar(/Continuar/);
  expect(botao()).toBe("Ligar a música");
  await t.tocar(/Continuar/);
  expect(botao()).toBe("Desligar a música");
});
it("o arquivo da música abre sem conta: a porta de login não pode ficar na frente dele", async () => {
  const { readFileSync, existsSync } = await import("node:fs");
  const regra = JSON.parse(`"${/matcher: \["(.+)"\]/.exec(readFileSync("proxy.ts", "utf8"))![1]}"`) as string;
  const passaPelaPorta = new RegExp(`^${regra}$`);
  expect(passaPelaPorta.test("/templo")).toBe(true);
  expect(passaPelaPorta.test("/som/travessia.m4a")).toBe(false);
  expect(existsSync("public/som/travessia.m4a")).toBe(true);
  abrirEm("/");
});
