import { useId } from "react";
import { COGUMELOS, FIO_CENTRAL, FIOS, FOLHAS, RAIOS, SEMENTE, TERRA, TRONCO, TRONCO_CHEIO, VEIOS } from "@/lib/igreja/cruzViva";

/** O sinal da Igreja: a cruz que é árvore. `nasce` faz o desenho brotar uma vez, da terra para cima; `relevo` a funde em ouro. */
export function CruzViva({ className = "", nasce = false, relevo = false }: { className?: string; nasce?: boolean; relevo?: boolean }) {
  const id = useId();
  const luz = relevo ? "var(--halo-sol)" : "currentColor";
  const ouro = relevo ? `url(#${id}-ouro)` : "none";
  const espelho = "matrix(-1 0 0 1 320 0)";
  return (
    <svg viewBox="0 0 320 380" aria-hidden className={`cruz-viva ${nasce ? "cruz-nasce" : ""} ${relevo ? "cruz-relevo" : ""} ${className}`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor={luz} stopOpacity=".5" />
          <stop offset=".45" stopColor={luz} stopOpacity=".13" />
          <stop offset="1" stopColor={luz} stopOpacity="0" />
        </radialGradient>
        {relevo && (
          <linearGradient id={`${id}-ouro`} gradientUnits="userSpaceOnUse" x1="70" y1="40" x2="240" y2="270">
            <stop offset="0" stopColor="#fff0c4" />
            <stop offset=".32" stopColor="#e3b75e" />
            <stop offset=".62" stopColor="#a8752a" />
            <stop offset=".82" stopColor="#e9c272" />
            <stop offset="1" stopColor="#7d551c" />
          </linearGradient>
        )}
      </defs>
      <circle className="cruz-luz" cx="160" cy="128" r="124" fill={`url(#${id})`} stroke="none" />
      <g className="cruz-halo" strokeWidth=".8" opacity=".6">
        <circle cx="160" cy="128" r="100" />
        <circle cx="160" cy="128" r="96" strokeWidth=".4" />
        <path d={RAIOS} />
      </g>
      <g className="cruz-fios" strokeWidth=".9" opacity=".75">
        <path pathLength={1} d={FIO_CENTRAL} />
        {FIOS.map((d) => <path key={d} pathLength={1} d={d} />)}
        <g transform={espelho}>{FIOS.map((d) => <path key={d} pathLength={1} d={d} />)}</g>
      </g>
      <path className="cruz-terra" pathLength={1} d={TERRA} strokeWidth="1" />
      <path className="cruz-tronco" pathLength={1} d={relevo ? TRONCO_CHEIO : TRONCO} fill={ouro} strokeWidth={relevo ? 1 : 1.9} />
      <path className="cruz-broto" d={VEIOS} strokeWidth=".7" opacity=".6" />
      <g className="cruz-broto" fill={ouro} strokeWidth={relevo ? 0.8 : 1.2}>
        {FOLHAS.map((d) => <path key={d} d={d} />)}
        <g transform={espelho}>{FOLHAS.map((d) => <path key={d} d={d} />)}</g>
        {COGUMELOS.map((d) => <path key={d} d={d} />)}
      </g>
      <path className="cruz-semente" d={SEMENTE} fill="currentColor" stroke="none" />
    </svg>
  );
}
