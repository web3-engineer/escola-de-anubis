"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { diferenca, useGiro } from "./useGiro";

const resto = (n: number, total: number) => ((n % total) + total) % total;

/** Qual casa está no alto quando a roda girou `giro` graus. */
export const casaNoAlto = (giro: number, total: number) => resto(Math.round((-giro * total) / 360), total);
/** O giro mais próximo de `de` que põe a casa `n` no alto. */
export const giroDaCasa = (n: number, total: number, de: number) => de + diferenca(resto(de, 360), resto((-n * 360) / total, 360));

/**
 * Uma roda com `total` casas: a que está no alto é a escolhida. Gira com o dedo, com embalo, e sempre para numa casa.
 * O giro vai para a variável --giro do elemento.
 */
export function useRoleta(ref: RefObject<HTMLElement | null>, total: number, inicial: number) {
  const calmo = useMenosMovimento();
  const [n, setN] = useState(inicial);
  const giro = useRef((-inicial * 360) / total);
  const pedido = useRef(0);

  const por = useCallback((g: number, escolher: boolean) => {
    giro.current = g;
    ref.current?.style.setProperty("--giro", `${g.toFixed(2)}deg`);
    if (escolher) setN(casaNoAlto(g, total));
  }, [ref, total]);

  const levar = useCallback((alvo: number, escolher: boolean) => {
    cancelAnimationFrame(pedido.current);
    if (calmo) return por(alvo, true);
    let antes = 0;
    const andar = (t: number) => {
      const dt = antes ? Math.min(0.05, (t - antes) / 1000) : 0.016;
      antes = t;
      const falta = alvo - giro.current;
      if (Math.abs(falta) < 0.05) return por(alvo, escolher);
      por(giro.current + falta * (1 - Math.exp(-dt * 7)), escolher);
      pedido.current = requestAnimationFrame(andar);
    };
    pedido.current = requestAnimationFrame(andar);
  }, [calmo, por]);

  useEffect(() => () => cancelAnimationFrame(pedido.current), []);

  /** Leva a casa `k` para o alto. */
  const ir = useCallback((k: number) => {
    const casa = resto(k, total);
    setN(casa);
    levar(giroDaCasa(casa, total, giro.current), false);
  }, [levar, total]);

  useGiro(ref, {
    aoGirar: (g) => { cancelAnimationFrame(pedido.current); por(giro.current + g, true); },
    aoSoltar: (v) => {
      const destino = giro.current + (calmo ? 0 : Math.max(-540, Math.min(540, v)) * 0.3);
      levar(giroDaCasa(casaNoAlto(destino, total), total, destino), true);
    },
  });

  return { n, ir };
}
