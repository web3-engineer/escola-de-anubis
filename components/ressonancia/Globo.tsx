"use client";

import { useEffect, useRef } from "react";
import { pontosDaTerra } from "@/lib/ressonancia/terra";
import { tempoDaFaixa, useTocador } from "@/lib/ressonancia/tocador";
import { NOMINAIS } from "@/lib/ressonancia/tipos";

const RAD = Math.PI / 180;
/** O centro da vista: os satélites veem as Américas e os dois oceanos. */
const LON = -58;
const LAT = -6;
/** Um coração: tum, e logo depois tá. */
export const pancada = (fase: number) => {
  const p = ((fase % 1) + 1) % 1;
  return Math.exp(-p * 9) + (p > 0.3 ? 0.55 * Math.exp(-(p - 0.3) * 9) : 0);
};

/**
 * A Terra viva: cada clarão é um raio que caiu de verdade, no lugar em que caiu. Os cinco anéis são as cinco ressonâncias, e
 * cada um dá em volta do planeta tantas ondas quantas ela tem de verdade: uma na primeira, cinco na quinta.
 */
export function Globo({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { leitura, tocando, atual } = useTocador();
  const vivo = useRef({ leitura, tocando, atual });
  useEffect(() => {
    vivo.current = { leitura, tocando, atual };
  }, [leitura, tocando, atual]);

  useEffect(() => {
    const tela = ref.current!;
    const ctx = tela.getContext("2d")!;
    const terra = pontosDaTerra();
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let [lado, dpr] = [0, 1];
    let visivel = true;
    let quadro = 0;
    let cor = "#dfc181";
    const medir = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      lado = tela.clientWidth;
      tela.width = tela.height = Math.round(lado * dpr);
      cor = getComputedStyle(tela).color;
      if (calmo) desenhar(0);
    };

    function desenhar(agora: number) {
      const { leitura: l, tocando: toca, atual: faixa } = vivo.current;
      const t = agora / 1000;
      const modos = l?.medidas.at(-1)?.modos;
      const f1 = faixa && toca ? faixa.f1 : (modos?.[0]?.f ?? NOMINAIS[0]);
      const bate = calmo ? 0.4 : pancada(((toca ? tempoDaFaixa() : t) * f1) / 8);
      const c = lado / 2;
      const R = lado * 0.335 * (1 + 0.012 * bate);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, lado, lado);

      // Os cinco anéis, entre o chão e o céu.
      ctx.strokeStyle = cor;
      for (let i = 0; i < 5; i++) {
        const forca = modos?.[i]?.a ?? 0.12;
        const raio = R * (1.09 + i * 0.075);
        const alto = R * (0.008 + 0.026 * forca) * (calmo ? 0.8 : Math.cos(t * 1.15 * ((modos?.[i]?.f ?? NOMINAIS[i]!) / f1)));
        ctx.globalAlpha = 0.28 + 0.6 * forca;
        ctx.lineWidth = 0.9 + 1.7 * forca;
        ctx.beginPath();
        for (let k = 0; k <= 180; k++) {
          const a = (k * Math.PI) / 90;
          const r = raio + alto * Math.cos((i + 1) * a + i * 0.7);
          ctx.lineTo(c + r * Math.sin(a), c - r * Math.cos(a));
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // O planeta à noite.
      const brilho = ctx.createRadialGradient(c, c, R * 0.9, c, c, R * 1.22);
      brilho.addColorStop(0, `rgb(120 176 255 / ${0.3 + 0.35 * bate})`);
      brilho.addColorStop(1, "rgb(120 176 255 / 0)");
      ctx.fillStyle = brilho;
      ctx.beginPath();
      ctx.arc(c, c, R * 1.22, 0, 7);
      ctx.fill();
      const mar = ctx.createRadialGradient(c - R * 0.35, c - R * 0.4, R * 0.1, c, c, R);
      mar.addColorStop(0, "#22365f");
      mar.addColorStop(0.6, "#101b38");
      mar.addColorStop(1, "#060a18");
      ctx.fillStyle = mar;
      ctx.beginPath();
      ctx.arc(c, c, R, 0, 7);
      ctx.fill();

      const lon = (LON + (calmo ? 0 : 16 * Math.sin(t / 19))) * RAD;
      const [cl, sl, cp, sp] = [Math.cos(lon), Math.sin(lon), Math.cos(LAT * RAD), Math.sin(LAT * RAD)];
      const ver = (x: number, y: number, z: number) => {
        const frente = x * cl + y * sl;
        return [c + R * (y * cl - x * sl), c - R * (z * cp - frente * sp), frente * cp + z * sp] as const;
      };
      ctx.fillStyle = "#e8c887";
      const p = Math.max(1, lado / 330);
      for (const [x, y, z] of terra) {
        const [px, py, fundo] = ver(x, y, z);
        if (fundo < 0.02) continue;
        ctx.globalAlpha = 0.2 + 0.62 * fundo;
        ctx.fillRect(px - p / 2, py - p / 2, p, p);
      }

      // Os raios da última leitura, um de cada vez, como caíram: um clarão, e a marca que se apaga.
      const raios = l?.raios;
      if (raios) {
        ctx.globalCompositeOperation = "lighter";
        const n = raios.pontos.length;
        raios.pontos.forEach(([la, lo, e], i) => {
          const cp2 = Math.cos(la * RAD);
          const [px, py, fundo] = ver(cp2 * Math.cos(lo * RAD), cp2 * Math.sin(lo * RAD), Math.sin(la * RAD));
          if (fundo < 0.03) return;
          const idade = calmo ? 1.2 : (((t - (i * raios.seg * 0.618) / Math.max(1, n) - i * 0.37) % raios.seg) + raios.seg) % raios.seg;
          const marca = Math.max(0, 1 - idade / 9);
          if (!marca) return;
          const clarao = Math.exp(-idade * 5) * (0.6 + 0.8 * e);
          const r = (lado / 100) * (0.55 + e * 0.5 + clarao * 4.2);
          const g = ctx.createRadialGradient(px, py, 0, px, py, r);
          g.addColorStop(0, `rgb(255 255 255 / ${Math.min(1, 0.55 * marca + clarao)})`);
          g.addColorStop(0.35, `rgb(150 205 255 / ${Math.min(1, 0.3 * marca + 0.7 * clarao)})`);
          g.addColorStop(1, "rgb(110 120 255 / 0)");
          ctx.globalAlpha = 0.35 + 0.65 * fundo;
          ctx.fillStyle = g;
          ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
        });
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.globalAlpha = 1;
    }

    const laco = (agora: number) => {
      quadro = visivel ? requestAnimationFrame(laco) : 0;
      desenhar(agora);
    };
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(tela);
    const tema = new MutationObserver(medir);
    tema.observe(document.documentElement, { attributeFilter: ["data-tema"] });
    const olhar = new IntersectionObserver(([e]) => {
      visivel = Boolean(e?.isIntersecting);
      if (visivel && !quadro && !calmo) quadro = requestAnimationFrame(laco);
    });
    olhar.observe(tela);
    // Sem movimento, o desenho só muda quando chega uma leitura nova.
    const parado = calmo ? setInterval(() => desenhar(0), 5000) : undefined;
    return () => {
      cancelAnimationFrame(quadro);
      clearInterval(parado);
      tamanho.disconnect();
      tema.disconnect();
      olhar.disconnect();
    };
  }, []);

  return <canvas ref={ref} role="img" aria-label="A Terra vista de cima, com os raios que acabaram de cair e os anéis das cinco ressonâncias" className={`block aspect-square w-full text-ouro ${className}`} />;
}
