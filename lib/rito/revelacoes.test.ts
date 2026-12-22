import { describe, expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { lerNodo, lerRaio, lerSigno } from "@/lib/conteudo/astro";
import { capitulo } from "@/lib/desperto/capitulos";
import { montarRevelacoes } from "./revelacoes";

const ler = { signo: lerSigno, nodo: lerNodo, raio: lerRaio };
const mapa = (hora: string | null) => calcularMapa({ data: "1990-03-02", hora, lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });

describe("montarRevelacoes", () => {
  it("com a hora: seis momentos, na ordem, todos com texto da Escola", () => {
    const r = montarRevelacoes(mapa("14:30"), capitulo(3), ler);
    expect(r.map((x) => x.chave)).toEqual(["sol", "lua", "asc", "nodo", "raio", "capitulo"]);
    expect(r.every((x) => x.texto && x.valor)).toBe(true);
    expect(r[0]!.valor).toBe("Peixes");
    expect(r[3]!.texto).not.toMatch(/^Missão/);
    expect(r.map((x) => x.fase)).toEqual([1, 2, 3, 4, 5, 5]);
  });
  it("sem a hora: não inventa Ascendente e diz o que é certo", () => {
    const r = montarRevelacoes(mapa(null), capitulo(1), ler);
    expect(r.map((x) => x.chave)).not.toContain("asc");
    expect(r[0]).toMatchObject({ valor: "Peixes", detalhe: "O Sol passou o dia inteiro neste signo" });
    expect(r[0]!.detalhe).not.toMatch(/\d+°/);
    expect(JSON.stringify(r)).not.toMatch(/casa \d|null|undefined/);
  });
  it("sem a hora, num dia de troca: mostra os dois signos e não escolhe um texto", () => {
    const virada = calcularMapa({ data: "1990-03-20", hora: null, lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
    const r = montarRevelacoes(virada, capitulo(1), ler);
    expect(r[0]!.valor).toBe("Peixes ou Áries");
    expect(r[0]!.texto).toMatch(/hora do nascimento/);
  });
  it("sem o texto de apoio, o momento ainda aparece", () => {
    const vazio = { signo: () => null, nodo: () => null, raio: () => null };
    expect(montarRevelacoes(mapa("14:30"), capitulo(1), vazio)).toHaveLength(6);
  });
});
