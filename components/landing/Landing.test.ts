import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));

import { Landing } from "./Landing";

const pagina = () => renderToStaticMarkup(createElement(Landing));
afterEach(() => vi.unstubAllEnvs());

describe("Landing", () => {
  it("as chamadas levam ao convite e à entrada", () => {
    const html = pagina();
    expect(html).toMatch(/href="\/rito\/convite"[^>]*>Iniciar meus estudos/);
    expect(html).toMatch(/href="\/rito\/entrar"[^>]*>Já sou aluno/);
  });
  it("quem já entrou vê o caminho de volta, sem convite nem entrada", () => {
    const html = renderToStaticMarkup(createElement(Landing, { voltar: { href: "/templo", nome: "Voltar ao Templo" } }));
    expect(html).toMatch(/href="\/templo"[^>]*>Voltar ao Templo/);
    expect(html).not.toMatch(/href="\/rito\//);
  });
  it("abre com o mestre interior e com Anúbis à vista", () => {
    const html = pagina();
    expect(html).toMatch(/<h1[^>]*>Encontre o seu mestre interior<\/h1>/);
    expect(html).toMatch(/alt="Anúbis de frente[^"]*"/);
  });
  it("nasce toda visível: as peças que surgem só se apagam pelo navegador", () => {
    const html = pagina();
    expect(html).toContain("data-surge");
    expect(html).not.toContain("data-fora");
  });
  it("todo link de seção aponta para uma seção que existe", () => {
    const html = pagina();
    const ancoras = [...html.matchAll(/href="#([a-z]+)"/g)].map((m) => m[1]!);
    expect(new Set(ancoras)).toEqual(new Set(["caminho", "escola", "duvidas"]));
    for (const id of ancoras) expect(html, id).toContain(`id="${id}"`);
  });
  it("explica o convite só enquanto a porta está fechada", () => {
    vi.stubEnv("PORTA_ABERTA", "");
    expect(pagina()).toContain("Como consigo um convite?");
    vi.stubEnv("PORTA_ABERTA", "1");
    const aberta = pagina();
    expect(aberta).not.toContain("Como consigo um convite?");
    expect(aberta).not.toMatch(/por convite/i);
  });
  it("chama as testemunhas sem inventar nenhuma, e deixa claro que relato não é promessa", () => {
    const html = pagina();
    expect(html).toMatch(/Uma casa feita de testemunhas/);
    expect(html).toMatch(/href="\/rito\/convite"[^>]*>Ser testemunha/);
    expect(html).toMatch(/não é promessa de resultado/);
    expect(html).not.toMatch(/<blockquote|<cite/);
  });
  it("não fala do Cristo nem da Igreja: isso fica para dentro da Escola", () => {
    expect(pagina()).not.toMatch(/crist[oã]|jesus|igreja|dogma|cruz-viva/i);
  });
  it("as sete portas vêm em ordem, cada uma com o seu cristal", () => {
    const html = pagina();
    const coluna = html.slice(html.indexOf("portas-coluna"), html.indexOf("portas-visor"));
    const lugares = ["O Chamado", "A Sombra", "A Travessia", "O Renascimento", "A Vontade", "A Obra", "O Retorno"].map((n) => coluna.indexOf(n));
    expect(lugares).toEqual([...lugares].sort((a, b) => a - b));
    expect(coluna.match(/cristal-porta/g)).toHaveLength(7);
  });
  it("diz que Anúbis é inteligência artificial e que não é tratamento", () => {
    expect(pagina()).toMatch(/inteligência artificial e não substitui médico/);
  });
  it("não promete o que a lei proíbe nem inventa número", () => {
    expect(pagina()).not.toMatch(/garantid|milagr|comprovad|em breve|\d+ ?mil |depoimento/i);
  });
});
