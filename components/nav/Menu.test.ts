// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Pendencias } from "@/lib/avisos/areas";
import { Cabecalho } from "./Cabecalho";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const abrirCaderno = vi.fn();
vi.mock("@/components/caderno/CadernoProvider", () => ({ useCaderno: () => ({ aberto: false, abrir: abrirCaderno, fechar: vi.fn() }) }));
const sair = vi.fn();
vi.mock("@/lib/perfil/acoes", () => ({ sair: () => sair() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/selo" }));
vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: string; alt: string }) => createElement("img", { src, alt }) }));

let el: HTMLDivElement;
let root: Root;

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
  abrirCaderno.mockClear();
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
});

afterEach(() => {
  act(() => root.unmount());
  el.remove();
});

function montar(props: { naoLidas?: number; areas?: Pendencias["areas"]; alquimia?: boolean } = {}) {
  act(() => root.render(createElement(Cabecalho, { pendencias: { total: props.naoLidas ?? 0, areas: props.areas ?? {}, paginas: [] }, alquimia: props.alquimia ?? false })));
}
const botaoMenu = () => el.querySelector<HTMLButtonElement>('header button[aria-haspopup="dialog"]')!;
const dialogo = () => el.querySelector("dialog")!;
const abrirMenu = () => act(() => botaoMenu().click());
const rotulos = () => [...dialogo().querySelectorAll("li")].map((li) => li.textContent?.replace(/\d+/g, "").trim());

it("abre com o ☰ e mostra os itens na ordem, sem Alquimia para quem não tem acesso", () => {
  montar();
  expect(dialogo().open).toBe(false);
  abrirMenu();
  expect(dialogo().open).toBe(true);
  expect(botaoMenu().getAttribute("aria-expanded")).toBe("true");
  expect(rotulos()).toEqual(["Como funciona", "Meu perfil", "Sala de aula", "Mensagens", "Igreja", "O coração da Terra", "Recomendações", "Caderno", "Meus convites", "Avisos", "Página inicial", expect.stringMatching(/^Modo (claro|escuro)$/)]);
});

it("mostra Alquimia Real para quem tem acesso", () => {
  montar({ alquimia: true });
  abrirMenu();
  expect(rotulos()).toContain("Alquimia Real");
  expect(dialogo().querySelector('a[href="/alquimia"]')).not.toBeNull();
});

it("Afiliados aparece no menu só para quem pode ver o programa", () => {
  montar();
  abrirMenu();
  expect(rotulos()).not.toContain("Afiliados");
  act(() => root.render(createElement(Cabecalho, { pendencias: { total: 0, areas: {}, paginas: [] }, alquimia: false, afiliados: true })));
  expect(rotulos()).toContain("Afiliados");
});

it("o Painel ADM é o primeiro item, e só para quem é ADM", () => {
  montar();
  abrirMenu();
  expect(dialogo().querySelector('a[href="/admin"]')).toBeNull();
  act(() => root.render(createElement(Cabecalho, { pendencias: { total: 0, areas: {}, paginas: [] }, alquimia: true, admin: true })));
  expect(rotulos()[0]).toBe("Painel ADM");
  expect(dialogo().querySelector('a[href="/admin"]')).not.toBeNull();
});

it("o Selo, o Caminho e a Balança moram no perfil: ele fica marcado e eles não têm item", () => {
  montar();
  abrirMenu();
  for (const h of ["/selo", "/caminho", "/balanca"]) expect(dialogo().querySelector(`a[href="${h}"]`), h).toBeNull();
  expect(dialogo().querySelector('a[href="/perfil"]')!.getAttribute("aria-current")).toBe("page");
  expect(dialogo().querySelector('a[href="/convites"]')!.getAttribute("aria-current")).toBeNull();
});

it("Caderno abre o caderno e fecha o menu", () => {
  montar();
  abrirMenu();
  const caderno = [...dialogo().querySelectorAll("button")].find((b) => b.textContent?.includes("Caderno"))!;
  act(() => caderno.click());
  expect(abrirCaderno).toHaveBeenCalledTimes(1);
  expect(dialogo().open).toBe(false);
});

it("sair da conta encerra a sessão e limpa os rascunhos do aparelho", async () => {
  localStorage.setItem("anubis:caderno:x", "rascunho");
  montar();
  abrirMenu();
  const botao = [...dialogo().querySelectorAll("button")].find((b) => b.textContent === "Sair da conta")!;
  await act(async () => botao.click());
  expect(sair).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem("anubis:caderno:x")).toBeNull();
});

it("apagar a conta leva direto à parte certa do perfil", () => {
  montar();
  abrirMenu();
  expect(dialogo().querySelector('a[href="/perfil#apagar-conta"]')!.textContent).toBe("Apagar minha conta");
});

it("Esc fecha o menu", () => {
  montar();
  abrirMenu();
  act(() => { dialogo().dispatchEvent(new Event("cancel", { cancelable: true })); });
  expect(dialogo().open).toBe(false);
  expect(botaoMenu().getAttribute("aria-expanded")).toBe("false");
});

it("tocar num link fecha o menu", () => {
  montar();
  abrirMenu();
  act(() => dialogo().querySelector<HTMLAnchorElement>('a[href="/igreja"]')!.click());
  expect(dialogo().open).toBe(false);
});

it("mostra o ponto de aviso e o contador quando há avisos não lidos", () => {
  montar({ naoLidas: 3 });
  expect(botaoMenu().querySelector("[data-aviso]")).not.toBeNull();
  abrirMenu();
  expect(dialogo().querySelector('a[href="/avisos"]')!.textContent).toContain("3");
});

it("o leitor de tela ouve quantos avisos há no ☰", () => {
  montar({ naoLidas: 3 });
  expect(botaoMenu().getAttribute("aria-label")).toBe("Abrir menu, 3 avisos não lidos");
  act(() => root.render(createElement(Cabecalho, { pendencias: { total: 1, areas: {}, paginas: [] }, alquimia: false })));
  expect(botaoMenu().getAttribute("aria-label")).toBe("Abrir menu, 1 aviso não lido");
});

it("sem avisos não há ponto", () => {
  montar({ naoLidas: 0 });
  expect(botaoMenu().getAttribute("aria-label")).toBe("Abrir menu");
  expect(botaoMenu().querySelector("[data-aviso]")).toBeNull();
});

it("a lupa leva à busca da Biblioteca", () => {
  montar();
  expect(el.querySelector('a[aria-label="Buscar na Biblioteca"]')!.getAttribute("href")).toBe("/biblioteca?buscar=1");
});

it("acende a bolinha só na área que tem novidade", () => {
  montar({ naoLidas: 3, areas: { "/caminho": 2, "/balanca": 1 } });
  abrirMenu();
  expect(dialogo().querySelector('a[href="/perfil"]')!.textContent).toBe("Meu perfil, 3 novidades");
  expect(dialogo().querySelectorAll("[data-bolinha]")).toHaveLength(1);
});
