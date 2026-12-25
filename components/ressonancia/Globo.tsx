"use client";

import { useEffect, useRef, useState } from "react";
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
 * O dedo a gira: para os lados, em qualquer lugar dela; um gesto que começa na vertical continua rolando a página.
 */
export function Globo({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { leitura, tocando, atual } = useTocador();
  const [longe, setLonge] = useState(false);
  const voltar = useRef(() => {});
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
    // Para onde a Terra está virada. Até a pessoa pegar nela, balança de leve em volta das Américas.
    let [lon, lat, vLon, vLat] = [LON, LAT, 0, 0];
    let modo: "embala" | "mao" | "solta" | "volta" = "embala";
    let desde = 0;
    let antes = 0;
    let fora = false;
    const girar = (agora: number) => {
      const dt = Math.min(0.05, Math.max(0, (agora - antes) / 1000));
      antes = agora;
      if (modo === "embala") {
        desde ||= agora;
        lon = LON + (calmo ? 0 : 16 * Math.sin((agora - desde) / 19000));
      } else if (modo === "solta") {
        lon += vLon * dt;
        lat = Math.max(-80, Math.min(80, lat + vLat * dt));
        vLon *= Math.exp(-2.2 * dt);
        vLat *= Math.exp(-3.5 * dt);
      } else if (modo === "volta") {
        const falta = ((LON - lon + 540) % 360 + 360) % 360 - 180;
        const p = calmo ? 1 : 1 - Math.exp(-4.5 * dt);
        lon += falta * p;
        lat += (LAT - lat) * p;
        if (Math.abs(falta) < 0.3 && Math.abs(LAT - lat) < 0.3) [modo, desde] = ["embala", 0];
      }
      const afastada = modo !== "volta" && Math.abs((((lon - LON + 540) % 360) + 360) % 360 - 180) > 65;
      if (afastada !== fora) setLonge((fora = afastada));
    };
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
      girar(agora);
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

      const [cl, sl, cp, sp] = [Math.cos(lon * RAD), Math.sin(lon * RAD), Math.cos(lat * RAD), Math.sin(lat * RAD)];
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
    // Um raio do globo na tela vale um radiano: a Terra acompanha o dedo.
    let [x0, y0, quando] = [0, 0, 0];
    const pegar = (e: PointerEvent) => {
      if (!e.isPrimary || e.button) return;
      tela.setPointerCapture(e.pointerId);
      [modo, x0, y0, quando, vLon, vLat] = ["mao", e.clientX, e.clientY, e.timeStamp, 0, 0];
    };
    const mover = (e: PointerEvent) => {
      if (modo !== "mao" || !e.isPrimary) return;
      const graus = 1 / (lado * 0.335 * RAD);
      const [dx, dy] = [(x0 - e.clientX) * graus, (e.clientY - y0) * graus];
      const dt = Math.max(0.001, (e.timeStamp - quando) / 1000);
      lon += dx;
      lat = Math.max(-80, Math.min(80, lat + dy));
      const limite = (v: number) => Math.max(-400, Math.min(400, v));
      [vLon, vLat] = [limite(0.6 * vLon + (0.4 * dx) / dt), limite(0.6 * vLat + (0.4 * dy) / dt)];
      [x0, y0, quando] = [e.clientX, e.clientY, e.timeStamp];
      if (calmo) desenhar(0);
    };
    const soltar = (e: PointerEvent) => {
      if (modo !== "mao" || !e.isPrimary) return;
      // Quem parou o dedo antes de soltar quer que ela fique ali.
      if (calmo || e.timeStamp - quando > 90) [vLon, vLat] = [0, 0];
      modo = "solta";
    };
    const teclas = (e: KeyboardEvent) => {
      const passo = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key];
      if (!passo) return;
      e.preventDefault();
      [modo, vLon, vLat] = ["solta", 0, 0];
      lon += passo[0]!;
      lat = Math.max(-80, Math.min(80, lat + passo[1]!));
      if (calmo) desenhar(0);
    };
    voltar.current = () => {
      modo = "volta";
      if (calmo) desenhar(0);
    };
    tela.addEventListener("pointerdown", pegar);
    tela.addEventListener("pointermove", mover);
    tela.addEventListener("pointerup", soltar);
    tela.addEventListener("pointercancel", soltar);
    tela.addEventListener("keydown", teclas);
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
      tela.removeEventListener("pointerdown", pegar);
      tela.removeEventListener("pointermove", mover);
      tela.removeEventListener("pointerup", soltar);
      tela.removeEventListener("pointercancel", soltar);
      tela.removeEventListener("keydown", teclas);
      tamanho.disconnect();
      tema.disconnect();
      olhar.disconnect();
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      <canvas ref={ref} role="img" tabIndex={0} aria-label="A Terra vista do espaço, com os raios que acabaram de cair e os anéis das cinco ressonâncias. Use as setas para girar." className="terra-globo block aspect-square w-full rounded-full text-ouro" />
      {longe && (
        <button type="button" onClick={() => voltar.current()} className="absolute bottom-[21%] left-1/2 min-h-11 -translate-x-1/2 rounded-full border border-[#dfc181]/60 bg-[#0b0d18]/85 px-4 text-[0.95rem] whitespace-nowrap text-[#f0dcae]">
          Voltar aos raios
        </button>
      )}
    </div>
  );
}
