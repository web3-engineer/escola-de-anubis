"use client";

import { useEffect, useRef } from "react";
import { naMesa, acordarSom, tom } from "@/lib/som/efeitos";
import { ESPECTRO, type Medida } from "@/lib/ressonancia/tipos";

const NOMES = ["Primeira", "Segunda", "Terceira", "Quarta", "Quinta"];
const lugar = (hz: number) => ((hz - ESPECTRO.de) / (ESPECTRO.ate - ESPECTRO.de)) * 100;
export const hertz = (f: number) => f.toFixed(1).replace(".", ",");
const hora = (iso: string) => new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

/** Da noite ao clarão: [posição, vermelho, verde, azul]. */
const CORES = [[0, 9, 12, 28], [0.35, 48, 38, 104], [0.6, 150, 86, 120], [0.8, 226, 164, 84], [1, 255, 246, 214]] as const;
function corDe(v: number): [number, number, number] {
  const k = Math.max(1, CORES.findIndex((c) => c[0] >= v));
  const [a, b] = [CORES[k - 1]!, CORES[k]!];
  const p = (v - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p, a[3] + (b[3] - a[3]) * p];
}

/** As cinco vozes: o desenho da última hora em cima e, embaixo, as 24 horas, uma linha por hora. O mesmo eixo serve aos dois. */
export function Espectro({ medidas }: { medidas: Medida[] }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const ultima = medidas.at(-1);
  useEffect(() => {
    const c = tela.current;
    if (!c || !medidas.length) return;
    const n = medidas[0]!.espectro.length;
    c.width = n;
    c.height = medidas.length;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(n, medidas.length);
    medidas.forEach((m, y) => m.espectro.forEach((v, x) => img.data.set([...corDe((v / 255) ** 1.25), 255], (y * n + x) * 4)));
    ctx.putImageData(img, 0, 0);
  }, [medidas]);
  if (!ultima) return null;

  const pontos = ultima.espectro.map((v, i) => `${((i + 0.5) / ultima.espectro.length) * 400} ${96 - (v / 255) * 88}`);
  const tocarSino = (f: number, i: number) => {
    acordarSom();
    naMesa((c, saida, t) => {
      tom(c, saida, t, { de: f * 32, pico: 0.22, sobe: 0.004, dura: 3.2 });
      tom(c, saida, t, { de: f * 64.2, pico: 0.05 + i * 0.004, sobe: 0.003, dura: 1.6 });
    });
  };

  return (
    <figure>
      <ol className="relative mb-2 h-[3.6rem]">
        {ultima.modos.map((m, i) => (
          <li key={i} className="absolute top-0 -translate-x-1/2" style={{ left: `${lugar(m?.f ?? [7.8, 14.3, 20.8, 26.6, 33][i]!)}%` }}>
            {m ? (
              <button type="button" onClick={() => tocarSino(m.f, i)} aria-label={`${NOMES[i]} ressonância, ${hertz(m.f)} hertz. Tocar o sino dela`} className="flex h-[3.4rem] min-w-11 flex-col items-center justify-end rounded-lg px-1 pb-1 font-titulo text-[1.2rem] leading-none text-ouro transition-colors hover:bg-ouro/12 active:bg-ouro/25 min-[420px]:text-[1.45rem]">
                {hertz(m.f)}
                <span className="mt-1 font-sans text-[0.8rem] text-cinza">Hz</span>
              </button>
            ) : (
              <span className="flex h-[3.4rem] min-w-11 flex-col items-center justify-end pb-1 text-center text-[0.8rem] leading-tight text-cinza">encoberta</span>
            )}
          </li>
        ))}
      </ol>
      <div className="overflow-hidden rounded-2xl bg-[#090c1c]">
        <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden className="block h-28 w-full">
          <defs>
            <linearGradient id="espectro-luz" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#ffe3a3" stopOpacity=".75" />
              <stop offset="1" stopColor="#7d5cc9" stopOpacity=".05" />
            </linearGradient>
          </defs>
          <path d={`M0 100L${pontos.join("L")}L400 100Z`} fill="url(#espectro-luz)" />
          <path d={`M${pontos.join("L")}`} fill="none" stroke="#ffe3a3" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
        </svg>
        <canvas ref={tela} aria-hidden className="block h-52 w-full" />
      </div>
      <figcaption className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 text-cinza">
        <span>Toque num número para ouvir o sino dele.</span>
        <span>De {hora(medidas[0]!.hora)}, no alto, até {hora(ultima.hora)}, embaixo.</span>
      </figcaption>
    </figure>
  );
}
