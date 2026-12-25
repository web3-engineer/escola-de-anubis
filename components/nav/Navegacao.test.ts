import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/templo", useRouter: () => ({ push() {}, refresh() {} }) }));

const { Navegacao } = await import("./Navegacao");

const barra = (html: string) => html.slice(html.indexOf("<ul"), html.indexOf("</ul>"));

describe("Navegacao", () => {
  /** Os itens que aparecem no celular: os que não levam "hidden". */
  const noCelular = (html: string) => barra(html).split("<li").slice(1).filter((li) => !li.slice(0, li.indexOf(">")).includes("hidden")).map((li) => /href="([^"]+)"/.exec(li)![1]);
  it("no celular são quatro lugares, com ou sem a aba de afiliados", () => {
    for (const afiliados of [false, true])
      expect(noCelular(renderToStaticMarkup(createElement(Navegacao, { afiliados })))).toEqual(["/templo", "/oraculo", "/biblioteca", "/forum"]);
  });
  it("no computador, Afiliados vem depois de Recomendações só para quem pode ver", () => {
    expect(renderToStaticMarkup(createElement(Navegacao))).not.toContain("Afiliados");
    const html = barra(renderToStaticMarkup(createElement(Navegacao, { afiliados: true })));
    expect(html.indexOf("Recomendações")).toBeLessThan(html.indexOf("Afiliados"));
    expect(html.indexOf("Afiliados")).toBeLessThan(html.indexOf("Igreja"));
  });
  it("no computador, o Painel ADM abre o grupo da pessoa, só para quem é ADM", () => {
    expect(renderToStaticMarkup(createElement(Navegacao))).not.toContain('href="/admin"');
    const html = renderToStaticMarkup(createElement(Navegacao, { admin: true }));
    expect(html).toContain("Painel ADM");
    expect(html.indexOf("</ul>")).toBeLessThan(html.indexOf('href="/admin"'));
    expect(html.indexOf('href="/admin"')).toBeLessThan(html.indexOf('href="/inicio"'));
    expect(noCelular(html)).toHaveLength(4);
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
