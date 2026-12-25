"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { CAPITULOS } from "@/lib/desperto/capitulos";
import { romano } from "@/lib/ritual/romano";
import { corDaPorta, CristalDaPorta } from "./CristalDaPorta";

const C = 200;
const FORA = 188;
const DENTRO = 130;
const FATIA = 360 / CAPITULOS.length;
const FOLGA = 2.2;
const ULTIMA = CAPITULOS.length - 1;

/** A primeira porta fica embaixo; as outras sobem pela esquerda até o alto e fecham a volta. */
const ponto = (r: number, grau: number) => {
  const a = ((grau + 90 - FATIA / 2) * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
};
const fatia = (i: number) => {
  const de = i * FATIA + FOLGA;
  const ate = (i + 1) * FATIA - FOLGA;
  return `M${ponto(FORA, de)}A${FORA} ${FORA} 0 0 1 ${ponto(FORA, ate)}L${ponto(DENTRO, ate)}A${DENTRO} ${DENTRO} 0 0 0 ${ponto(DENTRO, de)}Z`;
};

/**
 * As sete portas, de baixo para cima: a luz sobe pela coluna de cristais, da raiz à coroa, e no visor cada porta chega
 * por baixo e se abre. Anda sozinho até a pessoa escolher uma.
 */
export function AnelDasPortas() {
  const ref = useRef<HTMLDivElement>(null);
  const calmo = useMenosMovimento();
  const [{ atual, antes }, setPortas] = useState({ atual: 0, antes: -1 });
  const [andando, setAndando] = useState(true);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const o = new IntersectionObserver(([e]) => setVisivel(Boolean(e?.isIntersecting)), { threshold: 0.2 });
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);

  useEffect(() => {
    if (!andando || !visivel || calmo) return;
    // No alto, a coluna inteira acesa fica um pouco mais.
    const t = setTimeout(() => setPortas((p) => ({ atual: (p.atual + 1) % CAPITULOS.length, antes: p.atual })), atual === ULTIMA ? 5200 : 3200);
    return () => clearTimeout(t);
  }, [andando, visivel, calmo, atual]);

  const escolher = (i: number) => {
    if (i !== atual) setPortas({ atual: i, antes: atual });
    setAndando(false);
  };

  return (
    <div ref={ref} className="grid items-center gap-5 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
      <ol data-surge="" className="portas-coluna order-2 lg:order-1">
        {CAPITULOS.map((c, i) => (
          <li key={c.n} style={corDaPorta(i)} data-acesa={i <= atual} data-segue={i < atual}>
            <button type="button" onClick={() => escolher(i)} aria-pressed={i === atual} className="flex w-full items-center gap-4 text-left lg:py-1">
              <CristalDaPorta porta={i} className="w-[3.7rem] shrink-0" />
              <span className="min-w-0 flex-1">
                <span className={`block font-titulo text-[1.25rem] transition-colors duration-500 ${i === atual ? "text-ouro" : "text-pergaminho/80"}`}>{c.nome}</span>
                <span className="porta-tema" data-aberta={i === atual}><span className="block font-leitura text-[1.25rem] leading-snug text-pergaminho">{c.tema}</span></span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div data-surge="" className="cristal relative order-1 mx-auto w-full max-w-[15.5rem] rounded-full! p-2 lg:max-w-[30rem] lg:p-3 lg:order-2">
        <div className="relative">
          <svg viewBox="0 0 400 400" aria-hidden className="block w-full">
            {CAPITULOS.map((c, i) => {
              const meio = ponto((FORA + DENTRO) / 2, (i + 0.5) * FATIA).split(" ");
              return (
                <g key={c.n} onClick={() => escolher(i)} style={corDaPorta(i)} className="anel-porta cursor-pointer" data-acesa={i <= atual} data-atual={i === atual}>
                  <path d={fatia(i)} />
                  <text x={meio[0]} y={meio[1]} textAnchor="middle" dominantBaseline="central" className="font-titulo text-[24px] lg:text-[20px]">{romano(c.n)}</text>
                </g>
              );
            })}
          </svg>
          <div aria-hidden className="portas-visor">
            {CAPITULOS.map((c, i) => (
              <div key={c.n} data-atual={i === atual} style={{ ...corDaPorta(i), "--lugar": i === atual ? 0 : i === antes ? -1 : 1 } as CSSProperties}>
                <Porta porta={i} />
                <span className="hidden font-titulo text-[min(1.2rem,8cqw)] leading-tight whitespace-nowrap lg:block">{c.nome}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Uma porta de pedra e ouro: as folhas se abrem para a luz do cristal. */
function Porta({ porta }: { porta: number }) {
  return (
    <div className="porta-figura">
      <svg viewBox="0 0 120 150" className="h-full w-auto">
        <path d="M4 150V60a56 56 0 0 1 112 0V150Z" className="porta-batente" />
        <path d="M16 150V60a44 44 0 0 1 88 0V150Z" className="porta-luz" />
        <path d="M16 150V60a44 44 0 0 1 44-44V150Z" className="porta-folha" />
        <path d="M104 150V60a44 44 0 0 0-44-44V150Z" className="porta-folha porta-folha-dir" />
        <path d="M4 150V60a56 56 0 0 1 112 0V150M16 150V60a44 44 0 0 1 88 0V150" className="porta-aro" />
      </svg>
      <CristalDaPorta porta={porta} className="absolute top-[56%] left-1/2 w-[62%] -translate-1/2" />
    </div>
  );
}
