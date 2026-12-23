/**
 * O desenho da Cruz Viva (320×380): a cruz é uma árvore, com a semente do Cristo no centro, folhas nos braços,
 * cogumelos ao pé e os fios da terra embaixo. Usado no componente e em scripts/gerar-arte-igreja.mjs.
 * Só a metade direita das partes simétricas: a esquerda é o espelho.
 */
export const TRONCO = "M160 44c-4 0-7 3-7 8v69h-52c-5 0-8 3-8 7s3 7 8 7h52v78c0 22-7 38-25 50M160 44c4 0 7 3 7 8v69h52c5 0 8 3 8 7s-3 7-8 7h-52v78c0 22 7 38 25 50";
/** O mesmo tronco como uma peça só, fechada, para poder ser preenchida (a versão em relevo). */
export const TRONCO_CHEIO = "M160 44c4 0 7 3 7 8v69h52c5 0 8 3 8 7s-3 7-8 7h-52v78c0 22 7 38 25 50H128c18-12 25-28 25-50v-78h-52c-5 0-8-3-8-7s3-7 8-7h52v-69c0-5 3-8 7-8Z";
export const VEIOS = "M160 58v56M160 146v74c0 14 3 26 9 36M160 220c0 14-3 26-9 36";
/** Espelhados: folhas do braço e do topo, fios da terra. */
export const FOLHAS = [
  "M219 121c2-15 13-23 28-22-1 14-12 23-28 22Zm4-3 15-12",
  "M227 130c12-7 25-3 31 9-13 7-26 3-31-9Zm6 1 17 6",
  "M196 121c-3-13 3-24 16-29 5 13-1 25-16 29Zm2-5 9-15",
  "M167 62c5-12 16-17 28-13-4 13-15 18-28 13Zm5-2 14-6",
  "M200 135c9 5 12 14 8 25-10-4-13-14-8-25Zm1 6 4 11",
];
export const FIOS = [
  "M176 264c10 14 26 18 40 32 8 8 10 20 22 28",
  "M168 264c4 20 16 32 20 50 3 12 1 22 8 34",
  "M196 280c16-2 28 2 40-4 10-4 16-2 26 2",
  "M186 306c10 2 18 8 22 18",
  "M216 296c12 0 22 4 34 2",
];
export const FIO_CENTRAL = "M160 262c0 26-5 40 0 62 2 12 0 24 0 40";
export const TERRA = "M52 264c40-8 74-5 108-3s70 5 108-3";
/** Chapéu e pé de cada cogumelo, já no lugar. */
export const COGUMELOS = [
  "M84 236c0-13 9-21 20-21s20 8 20 21c-12 4-28 4-40 0ZM100 239c1 9 0 16-3 23M108 239c-1 9 0 16 3 23",
  "M64 250c0-7 6-12 12-12s12 5 12 12c-7 3-17 3-24 0ZM75 252v11",
  "M206 244c0-10 8-17 17-17s17 7 17 17c-10 4-24 4-34 0ZM220 247c1 6 0 11-2 15M227 247c0 6 0 11 2 15",
];
export const SEMENTE = "M160 108c9 9 13 15 13 21a13 13 0 0 1-26 0c0-6 4-12 13-21Z";
/** 36 raios curtos e longos, de um halo com centro em (160, 128). */
export const RAIOS = Array.from({ length: 36 }, (_, i) => {
  const a = (i * 10 * Math.PI) / 180;
  const p = (r: number) => `${(160 + r * Math.cos(a)).toFixed(1)} ${(128 + r * Math.sin(a)).toFixed(1)}`;
  return `M${p(106)}L${p(i % 3 === 0 ? 120 : 112)}`;
}).join("");
