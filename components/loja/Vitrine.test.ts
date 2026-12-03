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
  const produtos = [{ id: "42", nome: "Incenso", categoria: "Incensos", descricao: "Aroma", link: "https://s.shopee.com.br/exemplo", botao: "Ver na Shopee", imagem: "https://example.com/foto.jpg", galeria: ["https://example.com/foto.jpg"] }];
  act(() => root.render(createElement(Vitrine, { produtos, produtoInicial: "42" })));
  expect(abrir).toHaveBeenCalledTimes(1);
  const link = el.querySelector("dialog a") as HTMLAnchorElement;
  expect(link.href).toBe(produtos[0]!.link);
  expect(link.target).toBe("_blank");
  act(() => root.unmount()); el.remove();
});
