// @vitest-environment jsdom
import { createElement as h } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { capitulo } from "@/lib/desperto/capitulos";
import { montarRevelacoes } from "@/lib/rito/revelacoes";
import { abrirTela } from "@/test/tela";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
import { Revelacao } from "./Revelacao";

const mapa = calcularMapa({ data: "1990-03-02", hora: "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
const revelacoes = montarRevelacoes(mapa, capitulo(3), { signo: () => null, nodo: () => null, raio: () => null });
let t: ReturnType<typeof abrirTela>;
afterEach(() => t.fechar());
const acesos = () => t.el.querySelectorAll('g.tracos-giro path[data-aceso="1"]').length;

it("nada do mapa aparece antes da hora: um momento por toque e, no fim, o Selo inteiro", async () => {
  t = abrirTela(h(Revelacao, { nome: "Centelha", mapa, revelacoes, proximo: { href: "/rito/frase", rotulo: "Guardar a minha chave" } }));
  for (const r of revelacoes) expect(t.el.textContent).not.toContain(r.valor);
  let antes = acesos();
  await t.tocar(/^Revelar$/);
  for (const [i, r] of revelacoes.entries()) {
    expect(t.titulo()).toBe(r.valor);
    expect(acesos()).toBeGreaterThanOrEqual(antes);
    antes = acesos();
    if (revelacoes[i + 1]) expect(t.el.textContent).not.toContain(revelacoes[i + 1]!.rotulo);
    await t.tocar(i === revelacoes.length - 1 ? /Ver o meu Selo/ : /Revelar o próximo/);
  }
  expect(t.el.querySelectorAll("li")).toHaveLength(6);
  expect(t.el.querySelector("svg.tracos")?.getAttribute("data-fechada")).toBe("1");
  await t.tocar(/Guardar a minha chave/);
  expect(push).toHaveBeenCalledWith("/rito/frase");
});
