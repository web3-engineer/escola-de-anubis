"use client";

import { useSyncExternalStore } from "react";

/**
 * O limiar: se a abertura do rito já passou nesta aba. Quem chega direto num link de convite ainda não a viu.
 * Fica na sessão do navegador, para recarregar a página não repetir a cena.
 */
const CHAVE = "anubis:rito-aberto";
const ouvintes = new Set<() => void>();
let naMemoria = false;

function ler(): boolean {
  try {
    return naMemoria || sessionStorage.getItem(CHAVE) === "1";
  } catch {
    return naMemoria;
  }
}
export function cruzarLimiar() {
  naMemoria = true;
  try {
    sessionStorage.setItem(CHAVE, "1");
  } catch {
    // Navegação privada sem armazenamento: vale só até recarregar.
  }
  ouvintes.forEach((f) => f());
}
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
/** null enquanto não dá para saber (servidor e hidratação). */
export const useLimiar = (): boolean | null => useSyncExternalStore<boolean | null>(assinar, ler, () => null);
