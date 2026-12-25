"use client";

import { useEffect, useRef, type RefObject } from "react";

/** De a até b pelo lado mais curto, em graus (-180 a 180). */
export const diferenca = (a: number, b: number) => ((b - a + 540) % 360) - 180;

type Acoes = { /** Quantos graus o dedo andou em volta do centro. */ aoGirar: (graus: number) => void; /** Ao soltar: graus por segundo. Só quando houve arrasto. */ aoSoltar?: (velocidade: number) => void; aoPegar?: () => void; /** Soltou o dedo, com ou sem arrasto. */ aoLargar?: () => void };

/**
 * Girar com o dedo, como uma roleta, em volta do centro do elemento. No celular quem começa na vertical rola a página
 * (touch-action: pan-y no CSS). Depois de um arrasto, o toque não vira clique.
 */
export function useGiro(ref: RefObject<HTMLElement | null>, acoes: Acoes) {
  const a = useRef(acoes);
  useEffect(() => { a.current = acoes; });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let id = -1, antes = 0, x0 = 0, y0 = 0, andou = false, hora = 0, vel = 0;
    const angulo = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI;
    };
    const pegar = (e: PointerEvent) => {
      if (id !== -1 || (e.pointerType === "mouse" && e.button !== 0)) return;
      [id, antes, x0, y0, andou, hora, vel] = [e.pointerId, angulo(e), e.clientX, e.clientY, false, e.timeStamp, 0];
      a.current.aoPegar?.();
    };
    const mover = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      if (!andou) {
        if (Math.hypot(e.clientX - x0, e.clientY - y0) < 7) return;
        andou = true;
        antes = angulo(e);
        el.setPointerCapture(id);
      }
      const novo = angulo(e), d = diferenca(antes, novo), dt = Math.max(1, e.timeStamp - hora);
      vel = vel * 0.6 + (d / dt) * 1000 * 0.4;
      [antes, hora] = [novo, e.timeStamp];
      a.current.aoGirar(d);
    };
    const soltar = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      if (andou) a.current.aoSoltar?.(e.type === "pointerup" && e.timeStamp - hora < 90 ? vel : 0);
      a.current.aoLargar?.();
    };
    const clicar = (e: MouseEvent) => {
      if (!andou) return;
      andou = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const semArraste = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", pegar);
    el.addEventListener("pointermove", mover);
    el.addEventListener("pointerup", soltar);
    el.addEventListener("pointercancel", soltar);
    el.addEventListener("click", clicar, true);
    el.addEventListener("dragstart", semArraste);
    return () => {
      el.removeEventListener("pointerdown", pegar);
      el.removeEventListener("pointermove", mover);
      el.removeEventListener("pointerup", soltar);
      el.removeEventListener("pointercancel", soltar);
      el.removeEventListener("click", clicar, true);
      el.removeEventListener("dragstart", semArraste);
    };
  }, [ref]);
}
