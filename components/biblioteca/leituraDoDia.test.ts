// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { diaLocal } from "@/lib/ritual/dia";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const { marcarCuidado } = vi.hoisted(() => ({ marcarCuidado: vi.fn(async () => ({ ok: true })) }));
vi.mock("@/lib/cuidados/acoes", () => ({ marcarCuidado }));
const { useLeituraDoDia } = await import("./useLeituraDoDia");

let raiz: Root;
let ler: (a: string) => void;
const montar = (n: number) => act(() => raiz.render(createElement(function Sonda() { ler = useLeituraDoDia(n); return null; })));
beforeEach(() => {
  raiz = createRoot(document.createElement("div"));
  marcarCuidado.mockClear();
});
afterEach(() => act(() => raiz.unmount()));

it("cinco trechos diferentes marcam a leitura de hoje, uma vez só", async () => {
  montar(40);
  for (const a of ["1", "2", "2", "3", "4"]) ler(a);
  expect(marcarCuidado).not.toHaveBeenCalled();
  for (const a of ["5", "6", "7"]) ler(a);
  expect(marcarCuidado).toHaveBeenCalledTimes(1);
  expect(marcarCuidado).toHaveBeenCalledWith(diaLocal(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone), "estudo", true);
});
it("num capítulo curto, metade basta", () => {
  montar(4);
  ler("1");
  expect(marcarCuidado).not.toHaveBeenCalled();
  ler("2");
  expect(marcarCuidado).toHaveBeenCalledTimes(1);
});
it("sem sinal, tenta de novo no trecho seguinte", async () => {
  marcarCuidado.mockRejectedValueOnce(new Error("rede"));
  montar(2);
  ler("1");
  await act(async () => {});
  ler("2");
  expect(marcarCuidado).toHaveBeenCalledTimes(2);
});
