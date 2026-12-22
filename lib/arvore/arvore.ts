import type { Corpo, Signo } from "@/lib/astro/tipos";

/**
 * A Árvore da Vida como a Golden Dawn a organizou no fim do século XIX (tabelas no "777" de Crowley, 1909):
 * planetas nas sefirot, letras, signos e arcanos nos caminhos. É cabala hermética, não a judaica.
 * Urano, Netuno e Plutão ficam de fora: são acréscimos do século XX, sem consenso.
 */
export type Sefira = { n: number; slug: string; nome: string; sentido: string; planeta: Corpo | null; x: number; y: number };

export const SEFIROT: Sefira[] = [
  { n: 1, slug: "keter", nome: "Keter", sentido: "Coroa", planeta: null, x: 150, y: 36 },
  { n: 2, slug: "chokhmah", nome: "Chokhmah", sentido: "Sabedoria", planeta: null, x: 240, y: 104 },
  { n: 3, slug: "binah", nome: "Binah", sentido: "Entendimento", planeta: "saturno", x: 60, y: 104 },
  { n: 4, slug: "chesed", nome: "Chesed", sentido: "Misericórdia", planeta: "jupiter", x: 240, y: 214 },
  { n: 5, slug: "gevurah", nome: "Gevurah", sentido: "Rigor", planeta: "marte", x: 60, y: 214 },
  { n: 6, slug: "tiferet", nome: "Tiferet", sentido: "Beleza", planeta: "sol", x: 150, y: 272 },
  { n: 7, slug: "netzach", nome: "Netzach", sentido: "Vitória", planeta: "venus", x: 240, y: 366 },
  { n: 8, slug: "hod", nome: "Hod", sentido: "Esplendor", planeta: "mercurio", x: 60, y: 366 },
  { n: 9, slug: "yesod", nome: "Yesod", sentido: "Fundamento", planeta: "lua", x: 150, y: 424 },
  { n: 10, slug: "malkhut", nome: "Malkhut", sentido: "Reino", planeta: null, x: 150, y: 524 },
];

export const sefira = (n: number): Sefira => SEFIROT[n - 1]!;

/** `rotulo` é a posição da letra no traço (0 a 1), quando o meio cairia em cima de outra coisa. */
export type Caminho = { n: number; letra: string; nome: string; de: number; para: number; signo: Signo | null; arcano: string; rotulo?: number };

export const CAMINHOS: Caminho[] = [
  { n: 11, letra: "א", nome: "Aleph", de: 1, para: 2, signo: null, arcano: "O Louco" },
  { n: 12, letra: "ב", nome: "Beth", de: 1, para: 3, signo: null, arcano: "O Mago" },
  { n: 13, letra: "ג", nome: "Gimel", de: 1, para: 6, signo: null, arcano: "A Sacerdotisa" },
  { n: 14, letra: "ד", nome: "Daleth", de: 2, para: 3, signo: null, arcano: "A Imperatriz" },
  { n: 15, letra: "ה", nome: "Heh", de: 2, para: 6, signo: "aries", arcano: "O Imperador" },
  { n: 16, letra: "ו", nome: "Vav", de: 2, para: 4, signo: "touro", arcano: "O Hierofante" },
  { n: 17, letra: "ז", nome: "Zayin", de: 3, para: 6, signo: "gemeos", arcano: "Os Enamorados" },
  { n: 18, letra: "ח", nome: "Cheth", de: 3, para: 5, signo: "cancer", arcano: "O Carro" },
  { n: 19, letra: "ט", nome: "Teth", de: 4, para: 5, signo: "leao", arcano: "A Força" },
  { n: 20, letra: "י", nome: "Yod", de: 4, para: 6, signo: "virgem", arcano: "O Eremita" },
  { n: 21, letra: "כ", nome: "Kaph", de: 4, para: 7, signo: null, arcano: "A Roda da Fortuna" },
  { n: 22, letra: "ל", nome: "Lamed", de: 5, para: 6, signo: "libra", arcano: "A Justiça" },
  { n: 23, letra: "מ", nome: "Mem", de: 5, para: 8, signo: null, arcano: "O Enforcado" },
  { n: 24, letra: "נ", nome: "Nun", de: 6, para: 7, signo: "escorpiao", arcano: "A Morte" },
  { n: 25, letra: "ס", nome: "Samekh", de: 6, para: 9, signo: "sagitario", arcano: "A Temperança", rotulo: 0.38 },
  { n: 26, letra: "ע", nome: "Ayin", de: 6, para: 8, signo: "capricornio", arcano: "O Diabo" },
  { n: 27, letra: "פ", nome: "Peh", de: 7, para: 8, signo: null, arcano: "A Torre" },
  { n: 28, letra: "צ", nome: "Tzaddi", de: 7, para: 9, signo: "aquario", arcano: "A Estrela" },
  { n: 29, letra: "ק", nome: "Qoph", de: 7, para: 10, signo: "peixes", arcano: "A Lua" },
  { n: 30, letra: "ר", nome: "Resh", de: 8, para: 9, signo: null, arcano: "O Sol" },
  { n: 31, letra: "ש", nome: "Shin", de: 8, para: 10, signo: null, arcano: "O Julgamento" },
  { n: 32, letra: "ת", nome: "Tav", de: 9, para: 10, signo: null, arcano: "O Mundo", rotulo: 0.62 },
];

/** O caminho de um signo. Letra e signo já vêm assim no Sefer Yetzirah; o lugar na Árvore e o arcano são da Golden Dawn. */
export const caminhoDoSigno = (s: Signo): Caminho => CAMINHOS.find((c) => c.signo === s)!;

/** O que cada porta do Caminho do Desperto acende, de Malkhut a Keter. A divisão em sete é convenção da Escola. */
export const ACENDE_NA_PORTA: Record<number, number[]> = { 1: [10], 2: [9], 3: [8], 4: [7], 5: [6], 6: [5, 4], 7: [3, 2, 1] };

/** As sefirot acesas para quem está na porta `capitulo`, na ordem em que se acendem. */
export const sefirotAcesas = (capitulo: number): number[] =>
  Array.from({ length: Math.min(7, Math.max(1, capitulo)) }, (_, i) => ACENDE_NA_PORTA[i + 1]!).flat();

/** Um caminho acende quando as duas pontas estão acesas. */
export const caminhoAceso = (c: Caminho, acesas: readonly number[]) => acesas.includes(c.de) && acesas.includes(c.para);
