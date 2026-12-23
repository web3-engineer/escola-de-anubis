"use client";

import { useEffect, useRef, useState } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { CAPITULOS } from "@/lib/desperto/capitulos";
import { romano } from "@/lib/ritual/romano";

const C = 200;
const FORA = 188;
const DENTRO = 122;
const FATIA = 360 / CAPITULOS.length;
const FOLGA = 2.2;

const ponto = (r: number, grau: number) => {
  const a = ((grau - 90) * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
};
const fatia = (i: number) => {
  const de = i * FATIA + FOLGA;
  const ate = (i + 1) * FATIA - FOLGA;
  return `M${ponto(FORA, de)}A${FORA} ${FORA} 0 0 1 ${ponto(FORA, ate)}L${ponto(DENTRO, ate)}A${DENTRO} ${DENTRO} 0 0 0 ${ponto(DENTRO, de)}Z`;
};

/** As sete portas num anel que se acende: anda sozinho até a pessoa escolher uma. */
export function AnelDasPortas() {
  const ref = useRef<HTMLDivElement>(null);
  const calmo = useMenosMovimento();
  const [atual, setAtual] = useState(0);
  const [andando, setAndando] = useState(true);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const o = new IntersectionObserver(([e]) => setVisivel(Boolean(e?.isIntersecting)), { threshold: 0.3 });
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    if (!andando || !visivel || calmo) return;
    const t = setTimeout(() => setAtual((a) => (a + 1) % CAPITULOS.length), 3200);
    return () => clearTimeout(t);
  }, [andando, visivel, calmo, atual]);

  const escolher = (i: number) => {
    setAtual(i);
    setAndando(false);
  };
  const porta = CAPITULOS[atual]!;

  return (
    <div ref={ref} className="grid items-center gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
      <ol data-surge="" className="order-2 lg:order-1">
        {CAPITULOS.map((c, i) => (
          <li key={c.n}>
            <button
              type="button"
              onClick={() => escolher(i)}
              aria-pressed={i === atual}
              className={`w-full border-l-2 py-2.5 pl-5 text-left transition-colors duration-500 ${i === atual ? "border-ouro" : "border-bronze/25 hover:border-bronze"}`}
            >
              <span className={`block font-titulo text-[1.25rem] transition-colors duration-500 ${i === atual ? "text-ouro" : "text-pergaminho/80"}`}>{c.nome}</span>
              <span className="porta-tema" data-aberta={i === atual}><span className="block font-leitura text-[1.25rem] leading-snug text-pergaminho">{c.tema}</span></span>
            </button>
          </li>
        ))}
      </ol>
      <div data-surge="" className="cristal relative order-1 mx-auto w-full max-w-[30rem] rounded-full! p-3 lg:order-2">
        <svg viewBox="0 0 400 400" aria-hidden className="block w-full">
          {CAPITULOS.map((c, i) => {
            const meio = ponto((FORA + DENTRO) / 2, (i + 0.5) * FATIA).split(" ");
            return (
              <g key={c.n} onClick={() => escolher(i)} className="anel-porta cursor-pointer" data-acesa={i <= atual} data-atual={i === atual}>
                <path d={fatia(i)} />
                <text x={meio[0]} y={meio[1]} textAnchor="middle" dominantBaseline="central" className="font-titulo text-[20px]">{romano(c.n)}</text>
              </g>
            );
          })}
        </svg>
        <div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="max-w-[9ch] font-titulo text-[clamp(1.05rem,5vw,1.6rem)] leading-tight text-ouro">{porta.nome}</span>
        </div>
      </div>
    </div>
  );
}
