import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/templo", useRouter: () => ({ push() {}, refresh() {} }) }));

const { Navegacao } = await import("./Navegacao");

const barra = (html: string) => html.slice(html.indexOf("<ul"), html.indexOf("</ul>"));

describe("Navegacao", () => {
  it("sem a aba de afiliados tem cinco colunas", () => {
    const html = barra(renderToStaticMarkup(createElement(Navegacao)));
    expect(html).not.toContain("Afiliados");
    expect(html).toContain("grid-cols-5");
  });
  it("com a aba, Afiliados vem depois da Loja e a grade tem seis colunas", () => {
    const html = barra(renderToStaticMarkup(createElement(Navegacao, { afiliados: true })));
    expect(html).toContain("grid-cols-6");
    expect(html).toContain('href="/afiliados"');
    expect(html.indexOf("Loja")).toBeLessThan(html.indexOf("Afiliados"));
    expect(html.indexOf("Afiliados")).toBeLessThan(html.indexOf("Igreja"));
  });
  it("um estudo novo acende o Templo na barra, e só ele", () => {
    const html = barra(renderToStaticMarkup(createElement(Navegacao, { pendencias: { total: 1, areas: { "/caminho": 1 }, paginas: [] } })));
    expect(html.match(/data-bolinha/g)).toHaveLength(1);
    expect(html.indexOf("data-bolinha")).toBeLessThan(html.indexOf("Oráculo"));
  });
  it("a barra não leva ao Selo, ao Caminho nem à Balança: eles moram no perfil, que acende e fica marcado por eles", () => {
    const html = renderToStaticMarkup(createElement(Navegacao, { pendencias: { total: 1, areas: { "/balanca": 1 }, paginas: [] } }));
    for (const h of ["/selo", "/caminho", "/balanca"]) expect(html).not.toContain(`href="${h}"`);
    const perfil = html.slice(html.indexOf('href="/perfil"'));
    expect(perfil.slice(0, perfil.indexOf("</a>"))).toContain("data-bolinha");
  });
});
