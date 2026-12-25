import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { lerCarta, lerDicionarioCeu, listarCartas } from "./tarot";

describe("cartas do Tarô de Anúbis", () => {
  it("há 22 cartas, de 0 a 21, completas", () => {
    const cartas = listarCartas();
    expect(cartas.map((c) => c.n)).toEqual([...Array(22).keys()]);
    for (const c of cartas) {
      expect(c.titulo.length).toBeGreaterThan(2);
      expect(c.slug).toMatch(/^[a-z-]+$/);
      for (const k of ["resumo", "regencia", "luz", "sombra", "pratica", "corpo"] as const) expect(c[k].length).toBeGreaterThan(10);
    }
  });

  it("cada carta sem arte própria tem um PNG válido no baralho clássico", () => {
    const assinatura = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    for (const carta of listarCartas().filter((c) => !c.arte)) {
      const arquivo = path.join(process.cwd(), "public/arte/tarot", `${String(carta.n).padStart(2, "0")}.png`);
      expect(readFileSync(arquivo).subarray(0, 8)).toEqual(assinatura);
    }
  });

  it("capitulo_afim fica entre 1 e 7 e todo capítulo tem cartas", () => {
    const caps = new Set(listarCartas().map((c) => c.capituloAfim));
    expect([...caps].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("lerCarta devolve a carta pelo número e null fora do baralho", () => {
    expect(lerCarta(16)?.titulo).toBe("A Torre");
    expect(lerCarta(22)).toBeNull();
    expect(lerCarta(-1)).toBeNull();
  });

  it("cada carta tem o seu astro: os 12 signos, 7 planetas e 3 elementos, sem repetir", () => {
    const astros = listarCartas().map((c) => c.astro);
    expect(new Set(astros).size).toBe(22);
    expect([astros[13], astros[16], astros[18], astros[19]]).toEqual(["escorpiao", "marte", "peixes", "sol"]);
  });

  it("nenhuma leitura prevê o futuro nem incentiva a acordar de madrugada", () => {
    for (const c of listarCartas()) {
      const texto = [c.resumo, c.regencia, c.luz, c.sombra, c.pratica, c.corpo].join(" ");
      expect(texto).not.toMatch(/vai acontecer|vai chegar|você vai (morrer|ganhar|perder)|acorde às|acorde de madrugada/i);
    }
  });
});

describe("dicionário do céu", () => {
  it("tem todas as chaves", () => {
    const d = lerDicionarioCeu();
    expect(Object.keys(d.luas)).toHaveLength(12);
    expect(Object.keys(d.fases).sort()).toEqual(["cheia", "crescente", "minguante", "nova"]);
    expect(Object.keys(d.corpos).sort()).toEqual(["lua", "marte", "mercurio", "saturno", "sol", "venus"]);
    expect(Object.keys(d.aspectos).sort()).toEqual(["conjuncao", "oposicao", "quadratura", "sextil", "trigono"]);
    expect(Object.keys(d.alvos).sort()).toEqual(["asc", "lua", "sol"]);
  });

  it("cada aspecto tem verbo e tema", () => {
    for (const a of Object.values(lerDicionarioCeu().aspectos)) {
      expect(a.verbo.length).toBeGreaterThan(2);
      expect(a.tema.length).toBeGreaterThan(10);
    }
  });
});
