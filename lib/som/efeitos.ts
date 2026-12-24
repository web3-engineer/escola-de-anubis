"use client";

import { querMusica } from "./musica";

/**
 * Os sons dos totens do rito, feitos na hora pelo próprio navegador (nenhum arquivo para baixar): engrenagens que giram,
 * selos que se fecham, o portal que abre. Obedecem à mesma escolha da música: quem a desligou fica em silêncio.
 */
export type Efeito = "monta" | "encaixe" | "sobe" | "solta" | "nega" | "toque" | "portal";

export type Ctx = BaseAudioContext;

/** Um envelope que sobe em `sobe` segundos e some em `dura`. */
function envelope(c: Ctx, saida: AudioNode, t: number, pico: number, sobe: number, dura: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(pico, t + sobe);
  g.gain.exponentialRampToValueAtTime(0.0001, t + sobe + dura);
  g.connect(saida);
  return g;
}

export function tom(c: Ctx, saida: AudioNode, t: number, o: { de: number; ate?: number; pico: number; sobe?: number; dura: number; tipo?: OscillatorType }) {
  const sobe = o.sobe ?? 0.002;
  const osc = c.createOscillator();
  osc.type = o.tipo ?? "sine";
  osc.frequency.setValueAtTime(o.de, t);
  if (o.ate) osc.frequency.exponentialRampToValueAtTime(o.ate, t + sobe + o.dura);
  osc.connect(envelope(c, saida, t, o.pico, sobe, o.dura));
  osc.start(t);
  osc.stop(t + sobe + o.dura + 0.02);
}

const chiados = new WeakMap<Ctx, AudioBuffer>();
function chiado(c: Ctx) {
  let b = chiados.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    chiados.set(c, b);
  }
  return b;
}

export function sopro(c: Ctx, saida: AudioNode, t: number, o: { de: number; ate?: number; q: number; pico: number; sobe?: number; dura: number; filtro?: BiquadFilterType }) {
  const sobe = o.sobe ?? 0.001;
  const fonte = c.createBufferSource();
  fonte.buffer = chiado(c);
  fonte.loop = true;
  const f = c.createBiquadFilter();
  f.type = o.filtro ?? "bandpass";
  f.Q.value = o.q;
  f.frequency.setValueAtTime(o.de, t);
  if (o.ate) f.frequency.exponentialRampToValueAtTime(o.ate, t + sobe + o.dura);
  fonte.connect(f).connect(envelope(c, saida, t, o.pico, sobe, o.dura));
  fonte.start(t, (t * 7.3) % 1.5);
  fonte.stop(t + sobe + o.dura + 0.02);
}

/** Um dente de engrenagem que passa. */
function dente(c: Ctx, s: AudioNode, t: number, forca: number) {
  sopro(c, s, t, { de: 3400, q: 2.5, pico: 1.6 * forca, dura: 0.018 });
  tom(c, s, t, { de: 1750, ate: 900, pico: 0.4 * forca, dura: 0.026, tipo: "triangle" });
}

/** O ferrolho que entra: metal em cima, peso embaixo. */
function trava(c: Ctx, s: AudioNode, t: number, forca: number, altura = 1) {
  for (const [atraso, f] of [[0, 0.65], [0.07, 1]] as const) {
    sopro(c, s, t + atraso, { de: 2700 * altura, q: 3, pico: 0.75 * f * forca, dura: 0.035 });
    // Parciais que não combinam entre si: é o que o ouvido chama de metal.
    for (const [k, p] of [[1, 0.13], [2.76, 0.08], [5.4, 0.04]] as const) tom(c, s, t + atraso, { de: 430 * k * altura, pico: p * f * forca, dura: 0.2 / Math.sqrt(k) });
  }
  tom(c, s, t + 0.07, { de: 150, ate: 52, pico: 0.75 * forca, dura: 0.26 });
}

const PARTITURA: Record<Efeito, (c: Ctx, s: AudioNode, t: number) => void> = {
  // A máquina nasce: a engrenagem maior cresce girando e trava; as menores se encaixam uma a uma; a última fecha a placa.
  monta(c, s, t) {
    tom(c, s, t, { de: 42, ate: 98, pico: 0.42, sobe: 0.9, dura: 0.5 });
    sopro(c, s, t, { de: 200, ate: 1500, q: 0.8, pico: 0.3, sobe: 0.8, dura: 0.5 });
    // Começa depressa e freia, como o giro que se vê.
    for (let i = 0; i < 14; i++) dente(c, s, t + 0.1 + 1.0 * (i / 14) ** 1.7, 0.3 + i * 0.02);
    trava(c, s, t + 1.16, 0.8, 0.8);
    for (let i = 0; i < 11; i++) {
      const cai = t + 1.27 + i * 0.085;
      dente(c, s, cai, 0.6);
      tom(c, s, cai, { de: 620 * 2 ** ([0, 2, 5, 7, 9, 12, 14, 17, 19, 21, 24][i]! / 12), pico: 0.07, dura: 0.3, tipo: "triangle" });
    }
    tom(c, s, t + 1.7, { de: 293.7, pico: 0.1, sobe: 0.5, dura: 1.6 });
    tom(c, s, t + 1.7, { de: 440, pico: 0.07, sobe: 0.5, dura: 1.6 });
    trava(c, s, t + 2.38, 1);
  },
  // As engrenagens giram, o selo se fecha e a peça desce para o seu lugar.
  encaixe(c, s, t) {
    for (let i = 0; i < 8; i++) dente(c, s, t + 0.36 * (i / 8) ** 1.35, 0.55 + i * 0.05);
    trava(c, s, t + 0.4, 1);
    sopro(c, s, t + 0.46, { de: 340, ate: 1100, q: 1, pico: 0.42, sobe: 0.12, dura: 0.3 });
  },
  // Destrava, a corrente puxa para cima dente a dente, e o totem seguinte assenta com peso.
  sobe(c, s, t) {
    for (let i = 0; i < 8; i++) dente(c, s, t + 0.34 * (i / 8) ** 1.35, 0.55 + i * 0.05);
    trava(c, s, t + 0.38, 1);
    // Os elos seguem a velocidade da subida: devagar, depressa, devagar.
    for (let i = 1; i < 18; i++) {
      const k = i / 18;
      dente(c, s, t + 0.55 + 1.05 * (k < 0.5 ? Math.sqrt(k / 2) : 1 - Math.sqrt((1 - k) / 2)), 0.3 + 0.3 * Math.sin(Math.PI * k));
    }
    sopro(c, s, t + 0.5, { de: 180, ate: 900, q: 0.8, pico: 0.3, sobe: 0.6, dura: 0.6 });
    tom(c, s, t + 0.5, { de: 58, ate: 87, pico: 0.22, sobe: 0.6, dura: 0.55 });
    trava(c, s, t + 1.66, 0.85, 0.85);
  },
  // Voltar: os dentes correm ao contrário e a peça se solta.
  solta(c, s, t) {
    for (let i = 0; i < 6; i++) dente(c, s, t + i * 0.045, 0.75 - i * 0.07);
    sopro(c, s, t + 0.05, { de: 1100, ate: 300, q: 1, pico: 0.5, sobe: 0.08, dura: 0.3 });
  },
  // Não encaixou: duas batidas surdas.
  nega(c, s, t) {
    for (const a of [0, 0.13]) {
      tom(c, s, t + a, { de: 128, ate: 74, pico: 0.42, dura: 0.12 });
      sopro(c, s, t + a, { de: 520, q: 1.5, pico: 0.22, dura: 0.03 });
    }
  },
  toque(c, s, t) {
    dente(c, s, t, 0.4);
    tom(c, s, t, { de: 987.8, pico: 0.26, dura: 0.5 });
    tom(c, s, t, { de: 1480, pico: 0.1, dura: 0.35 });
  },
  // Os selos se acendem um a um, de baixo para cima, e o portal se abre.
  portal(c, s, t) {
    [0, 0.17, 0.34, 0.51].forEach((a, i) => {
      trava(c, s, t + a, 0.55 + i * 0.12, 1 + i * 0.16);
      tom(c, s, t + a, { de: [293.7, 370, 440, 587.3][i]!, pico: 0.12, sobe: 0.02, dura: 1.6 });
    });
    sopro(c, s, t + 0.6, { de: 160, ate: 3200, q: 0.9, pico: 0.22, sobe: 1.5, dura: 1.3 });
    tom(c, s, t + 0.6, { de: 44, ate: 98, pico: 0.4, sobe: 1.4, dura: 1.2 });
    for (const [f, p] of [[146.8, 0.09], [220, 0.07], [293.7, 0.06], [370, 0.045], [587.3, 0.03]] as const) tom(c, s, t + 0.9, { de: f, pico: p, sobe: 1.5, dura: 2.6 });
    tom(c, s, t + 2.1, { de: 92, ate: 34, pico: 0.6, sobe: 0.01, dura: 1.4 });
  },
};

/** Liga a mesa de som num contexto: um eco curto, de sala de pedra, e um limite para nada estourar. */
export function mesa(c: Ctx) {
  const entrada = c.createGain();
  entrada.gain.value = 0.5;
  const limite = c.createDynamicsCompressor();
  limite.threshold.value = -12;
  limite.ratio.value = 8;
  limite.attack.value = 0.002;
  const sala = c.createBuffer(2, Math.round(c.sampleRate * 1.3), c.sampleRate);
  for (let canal = 0; canal < 2; canal++) {
    const d = sala.getChannelData(canal);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.4;
  }
  const eco = c.createConvolver();
  eco.buffer = sala;
  const molhado = c.createGain();
  molhado.gain.value = 0.3;
  entrada.connect(limite);
  entrada.connect(eco).connect(molhado).connect(limite);
  limite.connect(c.destination);
  return entrada;
}

export const escrever = (c: Ctx, saida: AudioNode, efeito: Efeito, t: number) => PARTITURA[efeito](c, saida, t);

let ctx: AudioContext | undefined;
let saida: AudioNode | undefined;

/** O navegador só libera o som dentro de um toque: chamado no primeiro de cada página do rito, e de novo se o aparelho o suspender. */
export function acordarSom() {
  if (typeof AudioContext === "undefined" || !querMusica()) return;
  if (!ctx) {
    ctx = new AudioContext();
    saida = mesa(ctx);
  }
  if (ctx.state !== "running") void ctx.resume().catch(() => {});
}

/** Toca na mesa o que `escrever` puser nela, `atraso` segundos depois de agora. */
export function naMesa(escrever: (c: Ctx, saida: AudioNode, t: number) => void, atraso = 0) {
  if (!ctx || !saida || ctx.state === "closed" || !querMusica() || document.hidden) return;
  // Ainda acordando (o primeiro toque): o som sai assim que ele acordar, se não demorar.
  if (ctx.state !== "running") {
    const pedido = performance.now();
    const c = ctx;
    void c.resume().then(() => performance.now() - pedido < 400 && escrever(c, saida!, c.currentTime + 0.01 + atraso)).catch(() => {});
    return;
  }
  escrever(ctx, saida, ctx.currentTime + 0.005 + atraso);
}

/** `atraso` em segundos: para o som cair junto do movimento que ele acompanha. */
export const soar = (efeito: Efeito, atraso = 0) => naMesa(PARTITURA[efeito], atraso);
