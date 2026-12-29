import { describe, expect, it } from "vitest";
import { CAUDA, emendar, FIM, partesDaFala, PEDACO_DUAT } from "./duat";

const textos = (t: string) => partesDaFala(t).map((p) => p.texto);

it("com o servidor cheio (0,22 s por letra), um pedaço ainda fica longe dos 90 s do motor", () => {
  expect(PEDACO_DUAT * 0.22).toBeLessThanOrEqual(70);
});

describe("o texto da Anúbis Duat", () => {
  it("cada frase numa linha, e uma linha vazia entre parágrafos", () => {
    expect(textos("Nada está parado; tudo se move. Tudo vibra!\n\nQuem és tu? Responde.")).toEqual(["Nada está parado; tudo se move.\nTudo vibra!\n\nQuem és tu?\nResponde."]);
    expect(textos("Um verso\nque continua. Fim.")).toEqual(["Um verso que continua.\nFim."]);
  });
  it("abreviação, inicial e número de lista não são fim de frase", () => {
    expect(textos("O Dr. Westcott e S. L. Mathers, no séc. XIX, leram o cap. 3. Depois calaram.")).toEqual(["O Dr. Westcott e S. L. Mathers, no séc. XIX, leram o cap. 3.\nDepois calaram."]);
    expect(textos("1. O Princípio do Mentalismo. 2. O Princípio da Correspondência.")).toEqual(["1. O Princípio do Mentalismo.\n2. O Princípio da Correspondência."]);
    expect(textos("Em 300 a.C. Alexandria crescia... e crescia. Aspas: “Tudo é Uno.” Assim falou.")).toEqual(["Em 300 a.C. Alexandria crescia... e crescia.\nAspas: “Tudo é Uno.”\nAssim falou."]);
  });
  it("tira as marcas que não se leem, e parágrafo sem fala some", () => {
    expect(textos("O *ka*[1] vive.\n\n* * *\n\n[hieróglifo]\n\nSegue.")).toEqual(["O ka vive.\n\nSegue."]);
    expect(textos("* * *")).toEqual([]);
  });
  it("texto longo: pedaços no limite, sem perder palavra, com a pausa certa em cada emenda", () => {
    const frase = "A alma que atravessa a sala das duas verdades não leva ouro nem nome.";
    const p = partesDaFala(`${`${frase} `.repeat(12)}\n\n${`${frase} `.repeat(3)}`);
    expect(p.length).toBeGreaterThan(2);
    expect(p.every((x) => x.texto.length <= PEDACO_DUAT)).toBe(true);
    expect(p.map((x) => x.texto).join(" ").split(/\s+/).join(" ")).toBe(Array(15).fill(frase).join(" "));
    expect(new Set(p.slice(0, -1).map((x) => x.pausa))).toContain(0.75);
    // O pedaço que termina o parágrafo respira mais.
    const q = partesDaFala(`${`${frase} `.repeat(4)}\n\n${`${frase} `.repeat(4)}`);
    expect(q.map((x) => x.pausa)).toEqual([1.3, 1.3]);
  });
  it("frase maior que o limite é cortada numa vírgula, com pausa curta", () => {
    const p = partesDaFala(`${"e a barca seguiu pelo rio escuro, ".repeat(30)}até o amanhecer.`);
    expect(p.length).toBeGreaterThan(1);
    for (const x of p.slice(0, -1)) {
      expect(x.texto.endsWith(",")).toBe(true);
      expect(x.pausa).toBeLessThan(0.5);
    }
    expect(partesDaFala("palavra ".repeat(300)).every((x) => x.texto.length <= PEDACO_DUAT)).toBe(true);
  });
});

describe("a emenda", () => {
  const TAXA = 1000;
  /** Fala em valor cheio e, depois dela, a cauda em valor baixo. */
  const parte = (segundos: number, pausa: number, fala = 1000, cauda = 100) => {
    const n = segundos * TAXA, c = CAUDA * TAXA;
    return { pcm: Int16Array.from({ length: 2 * (n + c) }, (_, i) => (i < 2 * n ? fala : cauda)), pausa };
  };
  const juntar = (p: ReturnType<typeof parte>[]) => Int16Array.from(emendar(p, TAXA, 2).flatMap((x) => [...x]));

  it("a fala seguinte entra depois da pausa, com o eco da anterior ainda soando por baixo", () => {
    const s = juntar([parte(2, 0.75), parte(3, 1.3)]);
    const em = (t: number) => s[2 * Math.round(t * TAXA)];
    expect(s.length / 2 / TAXA).toBeCloseTo(2 + 0.75 + 3 + FIM, 2);
    expect(em(1.9)).toBe(1000);
    expect(em(2.4)).toBe(100); // a pausa: só o eco, nunca silêncio
    expect(em(2.8)).toBe(1100); // a voz nova por cima do eco
    expect(em(2 + CAUDA + 0.1)).toBe(1000);
  });
  it("o fim some devagar, sem estalo, e a pausa até o trecho seguinte é a de um parágrafo", () => {
    expect(FIM).toBe(1.3);
    const s = juntar([parte(1, 0.75)]);
    expect(s.length / 2 / TAXA).toBeCloseTo(1 + FIM, 2);
    expect(Math.abs(s.at(-1)!)).toBeLessThanOrEqual(1);
  });
  it("a soma nunca dá a volta no limite do som", () => {
    const s = juntar([parte(1, 0.75, 30000, 30000), parte(1, 0.75, 30000, 30000)]);
    expect(Math.min(...s)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...s)).toBe(32767);
  });
  it("três pedaços curtos: a cauda atravessa mais de uma emenda", () => {
    const s = juntar([parte(0.5, 0.25), parte(0.5, 0.25), parte(0.5, 1.3)]);
    expect(s.length / 2 / TAXA).toBeCloseTo(0.5 * 3 + 0.25 * 2 + FIM, 2);
    expect(s[2 * 1550]).toBe(1200); // a voz de agora com o eco das duas anteriores
  });
});
