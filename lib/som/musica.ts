"use client";

import { useSyncExternalStore } from "react";

/**
 * A música do rito (original: scripts/compor-musica.py). O navegador só deixa tocar depois de um toque da pessoa,
 * e por isso ela nasce em "Iniciar meus estudos". Fica fora das páginas para não recomeçar a cada etapa.
 */
const ARQUIVO = "/som/travessia.m4a";
const CHAVE = "anubis:som";
const VOLUME = 0.7;

let audio: HTMLAudioElement | undefined;
let tocando = false;
let fade: ReturnType<typeof setInterval> | undefined;
const ouvintes = new Set<() => void>();
const mudar = (t: boolean) => {
  tocando = t;
  ouvintes.forEach((f) => f());
};

/** Quem desligou uma vez não é surpreendido de novo. */
export function querMusica() {
  try {
    return localStorage.getItem(CHAVE) !== "nao";
  } catch {
    return true;
  }
}
function lembrar(quer: boolean) {
  try {
    localStorage.setItem(CHAVE, quer ? "sim" : "nao");
  } catch {
    // Navegação privada: vale só agora.
  }
}

/** Leva o volume até lá aos poucos. No iPhone o volume é do aparelho: ali quem suaviza é a própria gravação. */
function levar(ate: number, segundos: number, depois?: () => void) {
  clearInterval(fade);
  const a = audio!;
  const passo = (ate - a.volume) / (segundos * 20);
  let n = segundos * 20;
  fade = setInterval(() => {
    a.volume = Math.max(0, Math.min(1, a.volume + passo));
    if (--n > 0) return;
    clearInterval(fade);
    depois?.();
  }, 50);
}

/** Se o navegador recusa ou a rede falha, o próximo toque recomeça do zero. */
const tentar = () =>
  void audio!.play().catch(() => {
    if (audio!.error) audio!.load();
    mudar(false);
  });

/** Só funciona dentro de um toque. Se a pessoa a desligou antes, continua em silêncio. */
export function tocarMusica() {
  if (tocando || !querMusica()) return;
  if (!audio) {
    audio = new Audio(ARQUIVO);
    audio.loop = true;
    audio.volume = 0;
    document.addEventListener("visibilitychange", () => {
      if (!tocando) return;
      if (document.hidden) audio!.pause();
      else tentar();
    });
  }
  mudar(true);
  levar(VOLUME, 3);
  tentar();
}

/** Despede-se aos poucos, sem mexer na preferência. */
export function silenciarMusica(segundos = 1.6) {
  if (!tocando) return;
  mudar(false);
  levar(0, segundos, () => audio?.pause());
}

export function alternarMusica() {
  lembrar(!tocando);
  if (tocando) silenciarMusica(0.4);
  else tocarMusica();
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
export const useMusica = () => useSyncExternalStore(assinar, () => tocando, () => false);
