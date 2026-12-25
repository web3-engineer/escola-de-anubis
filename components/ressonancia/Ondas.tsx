"use client";

import { useEffect, useRef } from "react";
import { tempoDaFaixa, useTocador } from "@/lib/ressonancia/tocador";
import { NOMINAIS } from "@/lib/ressonancia/tipos";
import { pancada } from "./Globo";

/** As cinco vozes somadas numa onda só, com a força que o sensor mediu. Com a música tocando, ela cresce a cada batida do tambor. */
export function Ondas({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const estado = useTocador();
  const vivo = useRef(estado);
  useEffect(() => {
    vivo.current = estado;
  }, [estado]);

  useEffect(() => {
    const tela = ref.current!;
    const ctx = tela.getContext("2d")!;
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let [larg, alto, quadro, forca, cor] = [0, 0, 0, 0.4, "#dfc181"];
    let visivel = true;

    function desenhar(agora: number) {
      const { leitura, tocando, atual } = vivo.current;
      const t = calmo ? 0 : agora / 1000;
      const modos = leitura?.medidas.at(-1)?.modos;
      const f1 = tocando && atual ? atual.f1 : (modos?.[0]?.f ?? NOMINAIS[0]);
      const alvo = tocando ? 0.58 + 0.42 * pancada((tempoDaFaixa() * f1) / 8) : 0.45;
      forca += (alvo - forca) * (calmo ? 1 : 0.22);
      ctx.clearRect(0, 0, larg, alto);
      ctx.strokeStyle = cor;
      ctx.lineJoin = "round";
      // Três ecos da mesma onda, do mais claro ao mais apagado.
      for (let eco = 2; eco >= 0; eco--) {
        ctx.globalAlpha = [1, 0.42, 0.2][eco]!;
        ctx.lineWidth = [2, 1.4, 1.1][eco]!;
        ctx.beginPath();
        for (let x = 0; x <= larg; x += 2) {
          const u = x / larg;
          let y = 0;
          let soma = 0;
          for (let i = 0; i < 5; i++) {
            const a = modos?.[i]?.a ?? (modos ? 0 : 0.5 / (i + 1));
            const r = (modos?.[i]?.f ?? NOMINAIS[i]!) / f1;
            soma += a;
            y += a * Math.sin(2 * Math.PI * (3 * r * u - t * 0.3 * r) + i * 2.4 - eco * 0.35);
          }
          // Nas pontas a onda se recolhe.
          ctx.lineTo(x, alto / 2 + Math.tanh((1.5 * y) / Math.max(0.6, soma)) * Math.sin(Math.PI * u) ** 0.8 * (alto / 2 - 3) * forca * (1 - eco * 0.16));
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    const medir = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      [larg, alto] = [tela.clientWidth, tela.clientHeight];
      [tela.width, tela.height] = [Math.round(larg * dpr), Math.round(alto * dpr)];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cor = getComputedStyle(tela).color;
      desenhar(performance.now());
    };
    const anda = (agora: number) => {
      quadro = 0;
      if (!visivel || calmo) return;
      desenhar(agora);
      quadro = requestAnimationFrame(anda);
    };
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(tela);
    const tema = new MutationObserver(medir);
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
    const vista = new IntersectionObserver(([e]) => {
      visivel = e!.isIntersecting;
      if (visivel && !quadro) quadro = requestAnimationFrame(anda);
    });
    vista.observe(tela);
    return () => {
      cancelAnimationFrame(quadro);
      tamanho.disconnect();
      tema.disconnect();
      vista.disconnect();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`block text-ouro ${className}`} />;
}
