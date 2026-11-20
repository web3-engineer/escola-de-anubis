"use client";

import { useEffect, useRef } from "react";

/**
 * Poeira dourada subindo devagar atrás da Mesa. Canvas leve (~48 grãos), pausa com a aba oculta
 * e não roda com "reduzir movimento". Mesmo padrão de Fumaca.
 */
export function Poeira({ intensidade = 1 }: { intensidade?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const redimensionar = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    redimensionar();
    window.addEventListener("resize", redimensionar);

    type Grao = { x: number; y: number; r: number; vy: number; fase: number; a: number };
    const novo = (inicio = false): Grao => ({
      x: Math.random() * w,
      y: inicio ? Math.random() * h : h + 10,
      r: 0.5 + Math.random() * 1.6,
      vy: 0.08 + Math.random() * 0.22,
      fase: Math.random() * Math.PI * 2,
      a: (0.25 + Math.random() * 0.5) * intensidade,
    });
    const graos = Array.from({ length: 48 }, () => novo(true));

    let quadro = 0;
    let t = 0;
    const desenhar = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < graos.length; i++) {
        const g = graos[i]!;
        g.y -= g.vy;
        const cintila = 0.55 + 0.45 * Math.sin(t * 0.03 + g.fase);
        ctx.fillStyle = `rgba(214, 178, 108, ${Math.min(1, g.a * cintila)})`;
        ctx.beginPath();
        ctx.arc(g.x + Math.sin(t * 0.005 + g.fase) * 6, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
        if (g.y < -10) graos[i] = novo();
      }
      quadro = requestAnimationFrame(desenhar);
    };
    const visibilidade = () => {
      cancelAnimationFrame(quadro);
      if (!document.hidden) quadro = requestAnimationFrame(desenhar);
    };
    document.addEventListener("visibilitychange", visibilidade);
    quadro = requestAnimationFrame(desenhar);
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener("resize", redimensionar);
      document.removeEventListener("visibilitychange", visibilidade);
    };
  }, [intensidade]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
