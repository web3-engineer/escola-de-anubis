import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { ArvoreDeNascimento } from "./ArvoreDeNascimento";

const n = (hora: string | null, data = "1990-03-02") => ({ data, hora, lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
const tela = (capitulo: number, nascimento = n("14:30")) => renderToStaticMarkup(createElement(ArvoreDeNascimento, { mapa: calcularMapa(nascimento), nascimento, capitulo }));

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
  it("conta cada signo uma vez, mesmo com três planetas nele", () => {
    const html = tela(7);
    expect(html.split("A terra que sobe").length - 1).toBe(1);
    expect(html.split("É o mesmo signo de Saturno").length - 1).toBe(2);
  });
  it("sem a hora, não acende caminho de signo incerto e mostra os dois Nomes", () => {
    const html = tela(7, n(null, "1990-03-20"));
    expect(html).toContain("Sol em Peixes ou Áries");
    expect(html).toContain("Mumiah");
    expect(html).toContain("Vehuiah");
    expect(html).not.toMatch(/diaCerto|undefined|null|NaN/);
  });
});
