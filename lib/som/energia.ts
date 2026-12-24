"use client";

import type { Som } from "@/lib/ceu/sons";
import { naMesa, sopro, tom, type Ctx } from "./efeitos";

/** Ré menor pentatônico, o tom da música do rito: qualquer nota combina com ela. */
const ESCALA = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5, 1174.66, 1396.91];

/** De que lado se ouve; os aparelhos que não sabem ouvem no meio. */
function doLado(c: Ctx, saida: AudioNode, lado = 0) {
  if (!lado || !c.createStereoPanner) return saida;
  const p = c.createStereoPanner();
  p.pan.value = Math.max(-1, Math.min(1, lado)) * 0.75;
  p.connect(saida);
  return p;
}

/** A energia que corre pela linha: um sopro que se abre, um tom que sobe e um tremor que se apressa até chegar. */
function corrente(c: Ctx, s: AudioNode, t: number, dura: number, forca: number) {
  sopro(c, s, t, { de: 260, ate: 3000, q: 1.4, pico: 0.34 * forca, sobe: dura * 0.8, dura: dura * 0.2 + 0.7 });
  tom(c, s, t, { de: 73.4, ate: 146.8, pico: 0.3 * forca, sobe: dura * 0.75, dura: dura * 0.25 + 0.6 });
  const pulsa = c.createGain();
  pulsa.gain.value = 0.55;
  pulsa.connect(s);
  const tremor = c.createOscillator();
  const fundo = c.createGain();
  fundo.gain.value = 0.45;
  tremor.frequency.setValueAtTime(5, t);
  tremor.frequency.exponentialRampToValueAtTime(16, t + dura);
  tremor.connect(fundo).connect(pulsa.gain);
  tremor.start(t);
  tremor.stop(t + dura + 1);
  for (const [f, p] of [[220, 0.13], [293.66, 0.1], [440, 0.06]] as const) tom(c, pulsa, t, { de: f, ate: f * 2, pico: p * forca, sobe: dura * 0.85, dura: dura * 0.15 + 0.5, tipo: "triangle" });
}

/** A luz toca uma estrela: um cristal curto. */
function estrela(c: Ctx, s: AudioNode, t: number, nota: number) {
  const f = ESCALA[Math.min(ESCALA.length - 1, Math.max(0, nota))]!;
  tom(c, s, t, { de: f, pico: 0.2, sobe: 0.004, dura: 1 });
  tom(c, s, t, { de: f * 2.76, pico: 0.05, sobe: 0.002, dura: 0.35 });
  sopro(c, s, t, { de: 5200, q: 3, pico: 0.1, dura: 0.06 });
}

/** Tudo se ligou: a corrente pousa num acorde aberto, com peso embaixo. */
function alinha(c: Ctx, s: AudioNode, t: number, forca: number) {
  tom(c, s, t, { de: 110, ate: 73.4, pico: 0.5 * forca, sobe: 0.012, dura: 1.6 });
  for (const [f, p] of [[293.66, 0.16], [440, 0.13], [587.33, 0.11], [880, 0.07], [1174.66, 0.05]] as const) tom(c, s, t, { de: f, pico: p * forca, sobe: 0.02, dura: 2.6 });
  sopro(c, s, t, { de: 4200, ate: 900, q: 0.9, pico: 0.2 * forca, sobe: 0.02, dura: 0.9 });
}

export function escreverEnergia(c: Ctx, saida: AudioNode, som: Som, t: number) {
  const s = doLado(c, saida, som.lado);
  const forca = som.forte ? 1 : 0.72;
  if (som.tipo === "corrente") corrente(c, s, t, som.dura!, som.lado ? forca * 0.7 : forca);
  else if (som.tipo === "estrela") estrela(c, s, t, som.nota!);
  else alinha(c, s, t, forca);
}

/** Toca um som do céu agora, com as mesmas regras dos totens: só depois de um toque e nunca para quem desligou o som. */
export const soarEnergia = (som: Som) => naMesa((c, s, t) => escreverEnergia(c, s, som, t));
