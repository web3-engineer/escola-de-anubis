"use client";

import { useSyncExternalStore } from "react";
import type { Momento } from "./momento";

/** O céu que está em cena no rito. Fica fora das páginas para continuar no ar enquanto uma etapa dá lugar à outra. */
export type CeuEmCena = { momento: Momento; cidade: string; /** Página em que ele começou: só sai de cena depois que ela muda. */ de: string; visto: () => void };

let atual: CeuEmCena | null = null;
const ouvintes = new Set<() => void>();
const trocar = (c: CeuEmCena | null) => {
  if (c === atual) return;
  atual?.visto();
  atual = c;
  ouvintes.forEach((f) => f());
};
/** Abre a cena; a promessa se cumpre quando ela termina, é pulada ou fechada. */
export const abrirCeu = (momento: Momento, cidade: string) => new Promise<void>((visto) => trocar({ momento, cidade, de: window.location.pathname, visto }));
export const fecharCeu = () => trocar(null);

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
export const useCeuEmCena = () => useSyncExternalStore<CeuEmCena | null>(assinar, () => atual, () => null);
