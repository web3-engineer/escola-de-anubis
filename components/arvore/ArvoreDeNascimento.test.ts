import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { ArvoreDeNascimento, montarArvore } from "./ArvoreDeNascimento";

const n = (hora: string | null, data = "1990-03-02") => ({ data, hora, lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
const montar = (capitulo: number, nascimento = n("14:30")) => montarArvore(calcularMapa(nascimento), nascimento, capitulo);
/** Tudo o que chega ao navegador: a página e os momentos de cada esfera acesa. */
const tela = (capitulo: number, nascimento = n("14:30")) =>
  renderToStaticMarkup(createElement(ArvoreDeNascimento, { mapa: calcularMapa(nascimento), nascimento, capitulo })) +
  montar(capitulo, nascimento).esferas.map((e) => e.rotulo + e.titulo + renderToStaticMarkup(createElement(Fragment, null, ...e.momentos))).join("");

describe("ArvoreDeNascimento", () => {
  it("na primeira porta só mostra Malkhut, e o resto não vai para a página", () => {
    const html = tela(1);
    expect(html).toContain("Malkhut");
    expect(html).toContain("5 de Adar de 5750");
    expect(html).toContain("porta II");
    for (const oculto of ["Yesod", "Tiferet", "Keter", "Rochel", "Lua em"]) expect(html, oculto).not.toContain(oculto);
  });
  it("o Nome só aparece na sétima porta, e aí não há próxima", () => {
    expect(tela(6)).not.toContain("Rochel");
    const html = tela(7);
    expect(html).toContain("Rochel");
    expect(html).not.toContain("próxima luz");
  });
  it("a leitura começa pela luz mais nova e vem em momentos, terminando na prática", () => {
    const { esferas } = montar(5);
    expect(esferas.map((e) => e.n)).toEqual([6, 7, 8, 9, 10]);
    expect(esferas.every((e) => e.momentos.length === 3)).toBe(true);
    expect(montar(7).esferas.find((e) => e.n === 2)!.momentos).toHaveLength(2);
  });
  it("conta cada signo uma vez, mesmo com três planetas nele", () => {
    const html = tela(7);
    expect(html.split("A terra que sobe").length - 1).toBe(1);
    expect(html.split("É o mesmo signo de Saturno").length - 1).toBe(2);
  });
  it("sem a hora, não acende caminho de signo incerto e mostra os dois Nomes", () => {
    const semHora = n(null, "1990-03-20");
    const html = tela(7, semHora);
    expect(html).toContain("Sol em Peixes ou Áries");
    expect(html).toContain("Mumiah");
    expect(html).toContain("Vehuiah");
    expect(montar(7, semHora).meus).not.toContain(29); // Peixes
    expect(html).not.toMatch(/diaCerto|undefined|null|NaN/);
  });
});
