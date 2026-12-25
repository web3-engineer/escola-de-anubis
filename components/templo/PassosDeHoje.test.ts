// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cuidadosDoDia } from "@/lib/cuidados/cuidados";
import { diaLocal } from "@/lib/ritual/dia";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const { marcarCuidado } = vi.hoisted(() => ({ marcarCuidado: vi.fn(async () => ({ ok: true })) }));
vi.mock("@/lib/cuidados/acoes", () => ({ marcarCuidado }));
vi.mock("./FluxoDosPassos", () => ({ FluxoDosPassos: ({ alvo }: { alvo: number }) => createElement("i", { "data-alvo": alvo }) }));
const { PassosDeHoje } = await import("./PassosDeHoje");

const hoje = diaLocal(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
const ids = cuidadosDoDia(hoje).map((c) => c.id);
let el: HTMLElement;
let raiz: Root;
beforeEach(() => {
  el = document.body.appendChild(document.createElement("div"));
  raiz = createRoot(el);
  marcarCuidado.mockClear();
  localStorage.clear();
});
afterEach(() => {
  act(() => raiz.unmount());
  el.remove();
});
const montar = (p: Partial<Parameters<typeof PassosDeHoje>[0]> = {}) => act(() => raiz.render(createElement(PassosDeHoje, { carta: null, passo: null, cuidados: [], novidade: false, missoes: "MISSÕES", livro: null, obras: ["kybalion", "genesis"], ...p })));
const nos = () => [...el.querySelectorAll<HTMLButtonElement>("[aria-controls=passo-aberto]")];
const frase = () => el.querySelector("h2")!.textContent;
const alvo = () => el.querySelector("[data-alvo]")!.getAttribute("data-alvo");

it("começa fechado, com a energia indo ao primeiro passo, e abre no lugar", () => {
  montar();
  expect(frase()).toBe("Três passos esperam por você hoje.");
  expect(el.querySelector("#passo-aberto")!.getAttribute("data-aberto")).toBe("false");
  expect(alvo()).toBe("0");
  act(() => nos()[1]!.click());
  expect(nos().map((b) => b.getAttribute("aria-expanded"))).toEqual(["false", "true"]);
  expect(alvo()).toBe("2");
  act(() => nos()[1]!.click());
  expect(el.querySelector("#passo-aberto")!.getAttribute("data-aberto")).toBe("false");
});

it("três cuidados completam o passo; os de ontem não contam", () => {
  montar({ cuidados: [...ids.slice(0, 2).map((cuidado) => ({ dia: hoje, cuidado })), { dia: "2020-01-01", cuidado: ids[2]! }] });
  expect(frase()).toBe("Três passos esperam por você hoje.");
  montar({ cuidados: ids.slice(0, 3).map((cuidado) => ({ dia: hoje, cuidado })) });
  expect(frase()).toBe("Faltam dois passos no seu dia.");
});

it("o dia completo solta a energia até o fim", () => {
  montar({ carta: { dia: hoje, titulo: "O Sol" }, passo: new Date().toISOString(), cuidados: ids.map((cuidado) => ({ dia: hoje, cuidado })) });
  expect(frase()).toBe("O seu dia no Templo está completo.");
  expect(alvo()).toBe("3");
});

it("tocar no losango grava o cuidado de hoje", async () => {
  montar();
  await act(async () => el.querySelector<HTMLButtonElement>("[role=checkbox]")!.click());
  expect(marcarCuidado).toHaveBeenCalledWith(hoje, ids[0], true);
});

const estudo = () => el.querySelector<HTMLAnchorElement>("ol li:first-child a");

it("sem estudo pedido, o primeiro passo abre o livro da pessoa onde ela parou", () => {
  montar({ missoes: null });
  expect(estudo()!.getAttribute("href")).toBe("/biblioteca/textos/kybalion/1");
  localStorage.setItem("anubis:progresso:genesis", JSON.stringify({ cap: 4, ancora: "4-7", em: 5 }));
  localStorage.setItem("anubis:progresso:saiu", JSON.stringify({ cap: 1, ancora: "1-1", em: 9 }));
  montar({ missoes: null });
  expect(estudo()!.getAttribute("href")).toBe("/biblioteca/textos/genesis/4#4-7");
  montar({ missoes: null, cuidados: [{ dia: hoje, cuidado: "estudo" }] });
  expect(frase()).toBe("Faltam dois passos no seu dia.");
});

it("o estudo de um livro só abre direto na leitura; com mais coisas, abre a lista", () => {
  montar({ livro: "/biblioteca/textos/genesis" });
  expect(estudo()!.getAttribute("href")).toBe("/biblioteca/textos/genesis/1");
  expect(nos()).toHaveLength(1);
  montar();
  expect(estudo()).toBeNull();
  expect(nos()).toHaveLength(2);
});

it("a carta do dia abre a mesa num toque só, sem painel", () => {
  montar();
  expect(el.querySelector("ol li:nth-child(2) a")!.getAttribute("href")).toBe("/ritual?mesa=1");
});
