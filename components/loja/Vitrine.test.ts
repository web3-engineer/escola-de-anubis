// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Vitrine } from "./Vitrine";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it("abre o produto da notificação e mantém a compra na Shopee", () => {
  const abrir = vi.fn();
  HTMLDialogElement.prototype.showModal = abrir;
  const el = document.createElement("div"); document.body.appendChild(el);
  const root = createRoot(el);
  const produtos = [{ id: "42", nome: "Incenso", categoria: "Incensos", descricao: "Aroma", link: "https://s.shopee.com.br/exemplo", botao: "Ver na Shopee", imagem: "https://example.com/foto.jpg", galeria: ["https://example.com/foto.jpg"], preco: null, vendedor: null }];
  act(() => root.render(createElement(Vitrine, { produtos, produtoInicial: "42" })));
  expect(abrir).toHaveBeenCalledTimes(1);
  const link = el.querySelector("dialog a") as HTMLAnchorElement;
  expect(link.href).toBe(produtos[0]!.link);
  expect(link.target).toBe("_blank");
  act(() => root.unmount()); el.remove();
});

const produto = (id: string, categoria: string) => ({ id, nome: `Produto ${id}`, categoria, descricao: "", link: "https://s.shopee.com.br/x", botao: "Ver na Shopee", imagem: null, galeria: [], preco: null, vendedor: null });

it("filtra a vitrine pela categoria, com qualquer grafia", () => {
  const el = document.createElement("div"); document.body.appendChild(el);
  const root = createRoot(el);
  const produtos = [produto("1", "Cristal"), produto("2", "Incensos"), produto("3", " cristais ")];
  act(() => root.render(createElement(Vitrine, { produtos, categoria: "Cristais" })));
  expect([...el.querySelectorAll("li h3")].map((h) => h.textContent)).toEqual(["Produto 1", "Produto 3"]);
  act(() => root.unmount()); el.remove();
});

it("ao fechar o produto aberto por link, volta para a categoria em que estava", () => {
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  const el = document.createElement("div"); document.body.appendChild(el);
  const root = createRoot(el);
  const produtos = [produto("1", "Cristais")];
  act(() => root.render(createElement(Vitrine, { produtos, produtoInicial: "1", categoria: "Cristais" })));
  act(() => { el.querySelector("dialog")!.dispatchEvent(new Event("close")); });
  expect(window.location.pathname + window.location.search).toBe("/recomendacoes?categoria=Cristais");
  act(() => root.unmount()); el.remove();
});
