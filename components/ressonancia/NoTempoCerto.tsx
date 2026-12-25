"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { NOMINAIS } from "@/lib/ressonancia/tipos";
import { tocarSino } from "./Espectro";

const [CX, CY, RAIO] = [160, 118, 80];
const DE = 4;
const ATE = 36;
const NOMES = ["primeira", "segunda", "terceira", "quarta", "quinta"];

/** Quantas ondas cabem na volta da Terra nesta frequência: 1 na primeira voz, 2 na segunda, e o caminho entre elas. */
function ondasNaVolta(f: number) {
  const i = NOMINAIS.findIndex((m) => m > f);
  if (i === 0) return f / NOMINAIS[0];
  const k = i < 0 ? NOMINAIS.length - 1 : i;
  return k + (f - NOMINAIS[k - 1]!) / (NOMINAIS[k]! - NOMINAIS[k - 1]!);
}

/**
 * A onda depois de muitas voltas, cada uma um pouco mais fraca, todas somadas: 1 + d·e^(i2πn) + d²·e^(i4πn) + …
 * Quando n é inteiro as voltas se empilham e ela cresce; fora disso, umas apagam as outras e a ponta não encontra a cauda.
 */
function desenho(f: number, fase: number) {
  const n = ondasNaVolta(f);
  const d = 0.82;
  const [a, b] = [1 - d * Math.cos(2 * Math.PI * n), -d * Math.sin(2 * Math.PI * n)];
  const [re, im] = [a / (a * a + b * b), -b / (a * a + b * b)];
  let s = "";
  for (let k = 0; k <= 180; k++) {
    const t = (k * Math.PI) / 90;
    const [c, e] = [Math.cos(n * t - fase), Math.sin(n * t - fase)];
    const r = RAIO + 3.3 * (re * c - im * e);
    s += `${k ? "L" : "M"}${(CX + r * Math.sin(t)).toFixed(1)} ${(CY - r * Math.cos(t)).toFixed(1)}`;
  }
  return s;
}

/** Para sentir o que é ressonância: a pessoa procura a frequência em que a onda fecha a volta e cresce. */
export function NoTempoCerto() {
  const [f, setF] = useState(5.2);
  const onda = useRef<SVGPathElement>(null);
  const agora = useRef(f);
  const voz = NOMINAIS.findIndex((m) => Math.abs(m - f) < 0.35);
  useEffect(() => {
    agora.current = f;
  }, [f]);
  useEffect(() => {
    const e = onda.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let q = 0;
    const laco = (t: number) => {
      e.setAttribute("d", desenho(agora.current, t / 420));
      q = requestAnimationFrame(laco);
    };
    const olhar = new IntersectionObserver(([x]) => {
      cancelAnimationFrame(q);
      if (x?.isIntersecting) q = requestAnimationFrame(laco);
    });
    olhar.observe(e.ownerSVGElement!);
    return () => {
      cancelAnimationFrame(q);
      olhar.disconnect();
    };
  }, []);
  const mudar = (novo: number) => {
    const chegou = NOMINAIS.findIndex((m) => Math.abs(m - novo) < 0.35);
    if (chegou >= 0 && chegou !== voz) tocarSino(NOMINAIS[chegou]!, chegou);
    setF(novo);
  };

  return (
    <div className="mt-6 grid items-center gap-x-8 gap-y-4 sm:grid-cols-[17rem_1fr]">
      <svg viewBox="0 0 320 236" aria-hidden fill="none" className="mx-auto h-auto w-full max-w-[21rem] text-ouro">
        <circle cx={CX} cy={CY} r="45" fill="#13204a" stroke="currentColor" strokeWidth="1.2" />
        <use href="#terra-chao" transform={`translate(${CX} ${CY}) scale(.75) translate(${-CX} ${-CY})`} />
        <circle cx={CX} cy={CY} r="106" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 6" opacity=".7" />
        <path ref={onda} d={desenho(f, 0)} stroke={voz >= 0 ? "currentColor" : "var(--raio)"} strokeWidth={voz >= 0 ? 3.4 : 2.2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div>
        <label className="block">
          <span className="font-titulo text-[1.25rem] text-pergaminho">Arraste e ache onde a onda cresce</span>
          <input
            type="range"
            min={DE}
            max={ATE}
            step={0.1}
            value={f}
            onChange={(e) => mudar(Number(e.target.value))}
            aria-valuetext={`${f.toFixed(1).replace(".", ",")} hertz`}
            className="terra-trilho mt-3 w-full"
            style={{ "--p": `${((f - DE) / (ATE - DE)) * 100}%` } as CSSProperties}
          />
        </label>
        <p aria-live="polite" className="mt-2 min-h-[6.5rem] font-leitura text-[1.2rem] leading-snug text-pergaminho/95">
          <span className="mr-2 font-titulo text-[1.5rem] text-ouro tabular-nums">{f.toFixed(1).replace(".", ",")} Hz</span>
          {voz < 0
            ? "Fora do tempo. A onda dá a volta na Terra, não encontra a própria cauda e se apaga."
            : `Achou a ${NOMES[voz]} voz. ${voz ? `Cabem ${voz + 1} ondas certas na volta da Terra, e elas se somam.` : "Uma onda certa abraça a Terra inteira, e cada volta reforça a outra."}`}
        </p>
      </div>
    </div>
  );
}
