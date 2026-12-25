"use client";

import { useSyncExternalStore } from "react";
import type { Faixa, Ressonancia } from "./tipos";
import { ABAFADA, degrauDe, ganhoDe, gravarVolume, lerVolume, noDegrau } from "./volume";

/**
 * A música da Terra. Fica fora das páginas: continua tocando enquanto a pessoa lê, muda de sala ou apaga a tela.
 * A lista chega junto com a leitura e está sempre à mão, porque com a tela apagada o iPhone só troca de faixa na hora.
 */
export type EstadoTocador = { leitura: Ressonancia | null; semLeitura: boolean; atual: Faixa | null; tocando: boolean; falhou: boolean; /** De 0 a 100. */ volume: number; /** De quanto em quanto o regulador anda neste aparelho. */ passo: number };
const INICIO: EstadoTocador = { leitura: null, semLeitura: false, atual: null, tocando: false, falhou: false, volume: 100, passo: 5 };

let estado = INICIO;
const ouvintes = new Set<() => void>();
const mudar = (m: Partial<EstadoTocador>) => {
  estado = { ...estado, ...m };
  ouvintes.forEach((f) => f());
};
const assinar = (f: () => void) => {
  som();
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
export const useTocador = () => useSyncExternalStore(assinar, () => estado, () => INICIO);

/** A próxima: a mais nova que ainda não tocou; quando todas já tocaram, a que tocou há mais tempo. */
export function escolherProxima(faixas: Faixa[], ouvidas: number[]): Faixa | null {
  const nova = faixas.find((f) => !ouvidas.includes(f.id));
  if (nova) return nova;
  return [...faixas].sort((a, b) => ouvidas.lastIndexOf(a.id) - ouvidas.lastIndexOf(b.id))[0] ?? null;
}

let audio: HTMLAudioElement | null = null;
let ouvidas: number[] = [];
let seguidas = 0;
/** O iPhone não deixa a página mudar o volume: ali cada degrau do regulador é uma cópia mais baixa do arquivo. */
let mandaNoVolume = true;
const endereco = (f: Faixa) => {
  const d = mandaNoVolume ? 0 : degrauDe(estado.volume, abafos.size > 0);
  return `/api/ressonancia/faixa/${f.id}${d ? `?nivel=${d}` : ""}`;
};
function acertarVolume(a: HTMLAudioElement) {
  a.muted = estado.volume === 0;
  if (mandaNoVolume) a.volume = ganhoDe(estado.volume) * (abafos.size ? ABAFADA : 1);
}

function som(): HTMLAudioElement {
  if (audio) return audio;
  const a = (audio = new Audio());
  a.preload = "auto";
  a.volume = 0.5;
  mandaNoVolume = a.volume === 0.5;
  const guardado = lerVolume();
  // Sem avisar ninguém: quem chama já vai ler o estado novo.
  estado = { ...estado, volume: mandaNoVolume ? guardado : noDegrau(guardado), passo: mandaNoVolume ? 5 : 25 };
  acertarVolume(a);
  a.addEventListener("ended", () => tocarFaixa(escolherProxima(estado.leitura?.faixas ?? [], ouvidas)));
  a.addEventListener("playing", () => {
    seguidas = 0;
    mudar({ tocando: true, falhou: false });
  });
  // Pausa feita pelo aparelho (ligação, fone retirado, botão da tela apagada).
  a.addEventListener("pause", () => !a.ended && !segurada() && mudar({ tocando: false }));
  // A faixa saiu da lista ou a rede caiu: tenta outra, sem insistir para sempre.
  a.addEventListener("error", () => {
    if (!a.getAttribute("src")) return;
    if (++seguidas > 3) return mudar({ tocando: false, falhou: true });
    void atualizar().then(() => tocarFaixa(escolherProxima(estado.leitura?.faixas ?? [], ouvidas)));
  });
  return a;
}

export function tocarFaixa(f: Faixa | null) {
  if (!f) return mudar({ tocando: false });
  const a = som();
  ouvidas = [...ouvidas.filter((id) => id !== f.id), f.id].slice(-40);
  a.src = endereco(f);
  mudar({ atual: f, tocando: true, falhou: false });
  if (!segurada()) void a.play().catch((e: Error) => e.name === "NotAllowedError" && mudar({ tocando: false }));
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: f.titulo, artist: f.origem, album: "O coração da Terra", artwork: [{ src: "/icones/icone-512.png", sizes: "512x512", type: "image/png" }] });
  navigator.mediaSession.setActionHandler("play", alternarTerra);
  navigator.mediaSession.setActionHandler("pause", pausarTerra);
  navigator.mediaSession.setActionHandler("nexttrack", () => pularFaixa(1));
  navigator.mediaSession.setActionHandler("previoustrack", () => pularFaixa(-1));
}

export function pausarTerra() {
  audio?.pause();
  mudar({ tocando: false });
}

/** Liga ou desliga. Sem lista ainda, busca e toca em seguida. */
export function alternarTerra() {
  if (estado.tocando) return pausarTerra();
  if (estado.atual && audio && !audio.error) {
    mudar({ tocando: true });
    return void audio.play().catch(() => mudar({ tocando: false }));
  }
  const lista = estado.leitura?.faixas ?? [];
  if (lista.length) return tocarFaixa(escolherProxima(lista, ouvidas));
  som();
  void atualizar().then(() => tocarFaixa(escolherProxima(estado.leitura?.faixas ?? [], ouvidas)));
}

/** Anda na lista como ela aparece na tela: para a frente é a de baixo. */
export function pularFaixa(d: 1 | -1) {
  const lista = estado.leitura?.faixas ?? [];
  const i = lista.findIndex((f) => f.id === estado.atual?.id);
  tocarFaixa(lista[(i + d + lista.length) % lista.length] ?? null);
}

export const tempoDaFaixa = () => audio?.currentTime ?? 0;
export function irPara(segundos: number) {
  if (audio) audio.currentTime = segundos;
}

/** Quem pediu silêncio, ou só menos volume, e ainda não devolveu a vez. */
const abafos = new Map<symbol, "baixo" | "cala">();
const segurada = () => [...abafos.values()].includes("cala");

/** A voz que lê pede a música baixa; um vídeo com som pede que ela espere. Devolve a função que a traz de volta. */
export function abafarTerra(como: "baixo" | "cala"): () => void {
  const quem = Symbol();
  abafos.set(quem, como);
  acertar();
  return () => {
    if (abafos.delete(quem)) acertar();
  };
}
function acertar() {
  const a = audio;
  if (!a || !estado.atual) return;
  acertarVolume(a);
  if (!mandaNoVolume) {
    const certo = endereco(estado.atual);
    if (a.getAttribute("src") !== certo) {
      const t = a.currentTime;
      a.src = certo;
      a.currentTime = t;
    }
  }
  if (segurada()) a.pause();
  else if (estado.tocando && a.paused) void a.play().catch(() => mudar({ tocando: false }));
}

let assentar: ReturnType<typeof setTimeout> | undefined;
/** O regulador: de 0 (muda) a 100. No iPhone a troca de cópia espera o dedo assentar. */
export function mudarVolume(v: number) {
  const a = som();
  const volume = Math.min(100, Math.max(0, mandaNoVolume ? Math.round(v) : noDegrau(v)));
  if (volume === estado.volume) return;
  mudar({ volume });
  gravarVolume(volume);
  acertarVolume(a);
  if (mandaNoVolume) return;
  clearTimeout(assentar);
  assentar = setTimeout(acertar, 180);
}

let buscando: Promise<void> | null = null;
export function atualizar(): Promise<void> {
  return (buscando ??= fetch("/api/ressonancia", { signal: AbortSignal.timeout(15_000) })
    .then(async (r) => (r.ok ? mudar({ leitura: (await r.json()) as Ressonancia, semLeitura: false }) : mudar({ semLeitura: true })))
    .catch(() => mudar({ semLeitura: true }))
    .finally(() => (buscando = null)));
}
/** O que o servidor já mandou com a página. */
export const semear = (r: Ressonancia | null) => r && (!estado.leitura || r.em > estado.leitura.em) && mudar({ leitura: r });
