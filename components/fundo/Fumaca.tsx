"use client";

import { useEffect, useRef } from "react";

/**
 * Fumaça vermelha lenta subindo pelas bordas da tela.
 * Canvas leve (~24 volutas), pausa quando a aba está oculta e não roda com reduced-motion.
 */
export function Fumaca({ intensidade = 1 }: { intensidade?: number }) {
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

    type Voluta = { x: number; y: number; r: number; vy: number; fase: number; a: number };
    const nova = (inicio = false): Voluta => {
      const lado = Math.random() < 0.5 ? 0 : 1;
      return {
        x: lado ? w * (0.78 + Math.random() * 0.25) : w * (Math.random() * 0.22),
        y: inicio ? Math.random() * h : h + 80,
        r: 60 + Math.random() * 120,
        vy: 0.12 + Math.random() * 0.22,
        fase: Math.random() * Math.PI * 2,
        a: (0.05 + Math.random() * 0.06) * intensidade,
      };
    };
    const volutas = Array.from({ length: 24 }, () => nova(true));

    let quadro = 0;
    let t = 0;
    const desenhar = () => {
      t += 1;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < volutas.length; i++) {
        const v = volutas[i];
        v.y -= v.vy;
        const x = v.x + Math.sin(t * 0.004 + v.fase) * 40;
        const vida = Math.min(1, (h + 80 - v.y) / 300) * Math.min(1, v.y / 200);
        const g = ctx.createRadialGradient(x, v.y, 0, x, v.y, v.r);
        g.addColorStop(0, `rgba(150, 28, 24, ${v.a * vida})`);
        g.addColorStop(1, "rgba(150, 28, 24, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, v.y, v.r, 0, Math.PI * 2);
        ctx.fill();
        if (v.y < -v.r) volutas[i] = nova();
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

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full" />;
}
