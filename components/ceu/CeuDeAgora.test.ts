// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

const ler = vi.hoisted(() => vi.fn());
const atos = vi.hoisted(() => ({ um: () => {}, dois: () => {} }));
vi.mock("@/lib/ceu/acoes", () => ({ lerCeuDeAgora: ler }));
vi.mock("@/lib/ceu/cena", () => ({ iniciarCeu: (o: { aoFim: () => void }) => { atos.um = o.aoFim; return () => {}; } }));
vi.mock("@/lib/ceu/viagem", () => ({ iniciarViagem: (o: { aoFim: () => void }) => { atos.dois = o.aoFim; return { ir() {}, parar() {} }; } }));

let CeuDeAgora: typeof import("./CeuDeAgora").CeuDeAgora;
let t: ReturnType<typeof abrirTela> | undefined;
const filme = () => document.querySelector('[role=dialog][aria-label="O céu de agora"]');
const abrir = async (calmo = false) => {
  t = abrirTela(h("div", null, h("input"), h(CeuDeAgora)), { calmo });
  await act(async () => vi.dynamicImportSettled());
};
beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  ler.mockReset().mockImplementation(async () => ({ momento: { data: "2026-12-23", hora: "21:10", lat: 0, lon: 0, fuso: "America/Fortaleza" }, viagem: { paradas: [], marcas: [], agora: [], luaAoSol: 0 }, dia: false, ate: Date.now() + 3_600_000 }));
  ({ CeuDeAgora } = await import("./CeuDeAgora"));
});
afterEach(() => {
  t?.fechar();
  vi.useRealTimers();
});

it("ao abrir o app passa o céu de agora, em dois atos, e depois a pessoa segue", async () => {
  await abrir();
  expect(filme()!.textContent).toContain("23 de dezembro, 21:10");
  await act(async () => {
    atos.um();
    await vi.dynamicImportSettled();
  });
  await act(async () => vi.dynamicImportSettled());
  expect(filme()!.textContent).toContain("Você, no céu de hoje");
  vi.useFakeTimers();
  act(() => atos.dois());
  act(() => vi.advanceTimersByTime(3000));
  expect(filme()).toBeNull();
});
it("uma vez de dia, uma vez de noite: reabrir antes da virada não repete; depois dela, sim", async () => {
  await abrir();
  t!.fechar();
  await abrir();
  expect(filme()).toBeNull();
  expect(ler).toHaveBeenCalledTimes(1);
  t!.fechar();
  vi.spyOn(Date, "now").mockReturnValue(Date.now() + 3_700_000);
  await abrir();
  expect(filme()).not.toBeNull();
  vi.mocked(Date.now).mockRestore();
});
it("com menos movimento não há filme, e uma falha de rede não atrapalha o app", async () => {
  await abrir(true);
  expect(ler).not.toHaveBeenCalled();
  t!.fechar();
  ler.mockRejectedValue(new Error("rede"));
  await abrir();
  expect(filme()).toBeNull();
});
