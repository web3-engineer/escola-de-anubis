"use client";

import { useSyncExternalStore } from "react";
import { EVENTO_INSTALAR as EVENTO } from "./roteiroInstalar";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Janela = Window & { __anubisInstalar?: EventoInstalar | null; __anubisInstalado?: boolean };

/**
 * instalado: aberto como app, ou acabou de ser instalado. pronto: um toque instala. iphone: só pelo menu Compartilhar.
 * android e computador: pelo menu do navegador, quando houver.
 */
export type EstadoInstalar = "instalado" | "pronto" | "iphone" | "android" | "computador";

export function lerEstado(w: Janela = window): EstadoInstalar {
  const nav = w.navigator as Navigator & { standalone?: boolean };
  if (w.__anubisInstalado || nav.standalone === true || w.matchMedia?.("(display-mode: standalone)").matches) return "instalado";
  if (w.__anubisInstalar) return "pronto";
  // O iPad se apresenta como Mac; o toque o denuncia.
  if (/iphone|ipad|ipod/i.test(nav.userAgent) || (/macintosh/i.test(nav.userAgent) && nav.maxTouchPoints > 1)) return "iphone";
  return /android/i.test(nav.userAgent) ? "android" : "computador";
}

const assinar = (f: () => void) => {
  window.addEventListener(EVENTO, f);
  return () => window.removeEventListener(EVENTO, f);
};
/** null no servidor e na hidratação. */
export const useInstalar = (): EstadoInstalar | null => useSyncExternalStore<EstadoInstalar | null>(assinar, () => lerEstado(), () => null);

/** Abre o pedido do navegador (só por toque da pessoa). true se ela aceitou. A oferta só serve uma vez. */
export async function pedirInstalacao(): Promise<boolean> {
  const w = window as Janela;
  const oferta = w.__anubisInstalar;
  if (!oferta) return false;
  await oferta.prompt();
  const aceitou = (await oferta.userChoice).outcome === "accepted";
  w.__anubisInstalar = null;
  if (aceitou) w.__anubisInstalado = true;
  w.dispatchEvent(new Event(EVENTO));
  return aceitou;
}
