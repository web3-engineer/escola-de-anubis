// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

const router = { replace: vi.fn(), refresh: vi.fn() };
const gerar = vi.fn();
const anotada = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/rito/recuperar", () => ({ gerarFraseInicial: () => gerar(), fraseAnotada: () => anotada() }));
vi.mock("@/components/rito/OfertaDigital", () => ({ OfertaDigital: () => null }));
import { PrimeiraFrase } from "./PrimeiraFrase";

let t: ReturnType<typeof abrirTela>;
beforeEach(() => vi.clearAllMocks());
afterEach(() => t.fechar());

it("recarregou depois de gerar: diz que a frase já foi mostrada e leva a Minha conta", () => {
  t = abrirTela(h(PrimeiraFrase, { destino: "/rito/instalar", jaTem: true }));
  expect(t.el.textContent).toContain("só aparece uma vez");
  expect(t.el.querySelector("a")?.getAttribute("href")).toBe("/conta#frase");
  expect(t.botao(/Mostrar minha frase/)).toBeUndefined();
});
it("o aviso só se cumpre quando a pessoa confirma que anotou; se isso falhar, o rito segue", async () => {
  gerar.mockResolvedValue({ frase: "um dois tres quatro cinco seis" });
  anotada.mockRejectedValue(new Error("rede"));
  t = abrirTela(h(PrimeiraFrase, { destino: "/rito/instalar" }));
  await t.tocar(/Mostrar minha frase/);
  expect(anotada).not.toHaveBeenCalled();
  await act(async () => t.el.querySelector<HTMLInputElement>("input[type=checkbox]")!.click());
  await t.tocar(/Seguir/);
  expect(anotada).toHaveBeenCalledTimes(1);
  expect(router.replace).toHaveBeenCalledWith("/rito/instalar");
});
