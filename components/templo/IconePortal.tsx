import type { Portal } from "@/lib/templo/portais";
import { LuaPequena } from "./LuaPequena";

/** O ícone redondo de cada lugar do céu: a Terra, a roda do mapa, a Lua na fase de hoje e o dia do mês. */
export function IconePortal({ de, angulo, dia, className = "" }: { de: Portal; angulo: number; dia: number; className?: string }) {
  return (
    <span aria-hidden className={`portal-icone ${className}`}>
      {de === "/ressonancia" && <Terra />}
      {de === "/selo" && <RodaMiuda />}
      {de === "/templo/lua" && <LuaPequena angulo={angulo} className="h-full w-full" />}
      {de === "/templo/calendario" && <span className="portal-dia">{dia}</span>}
    </span>
  );
}

const Terra = () => (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs>
      <radialGradient id="pt-mar" cx=".34" cy=".3" r=".8"><stop offset="0" stopColor="#8fd8ff" /><stop offset=".4" stopColor="#2b7fce" /><stop offset="1" stopColor="#071a44" /></radialGradient>
      <radialGradient id="pt-noite" cx=".32" cy=".28" r=".82"><stop offset=".45" stopColor="#030817" stopOpacity="0" /><stop offset="1" stopColor="#030817" stopOpacity=".85" /></radialGradient>
      <clipPath id="pt-disco"><circle cx="30" cy="30" r="30" /></clipPath>
    </defs>
    <circle cx="30" cy="30" r="30" fill="url(#pt-mar)" />
    <g clipPath="url(#pt-disco)" fill="#7fbf6a">
      <path d="M13 6q8-6 16-3 2 4-3 6 3 3-2 7-5 1-4 5-4 1-5-4-6-1-6-6 1-4 4-5Z" />
      <path d="M22 26q7-2 11 3 7 1 6 7-4 3-4 8-4 4-5 10-4 1-4-5 0-6-4-10-4-7 0-13Z" fill="#69b05c" />
      <path d="M46 14q7-2 12 4v18q-7 3-9-4-7-3-6-9 0-6 3-9Z" fill="#c2b06a" />
    </g>
    <path d="M6 20q12-6 22 0t26-4M4 38q14 5 24 1t28 3" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2.6" strokeLinecap="round" />
    <circle cx="30" cy="30" r="30" fill="url(#pt-noite)" />
  </svg>
);

const RodaMiuda = () => (
  <svg viewBox="0 0 60 60" className="h-full w-full">
    <defs><radialGradient id="pt-ceu"><stop offset="0" stopColor="#5b3aa6" /><stop offset=".7" stopColor="#1c1140" /><stop offset="1" stopColor="#0b0720" /></radialGradient></defs>
    <circle cx="30" cy="30" r="30" fill="url(#pt-ceu)" />
    <g fill="none" stroke="#f0cf88">
      <circle cx="30" cy="30" r="25.5" strokeWidth="1.8" />
      <circle cx="30" cy="30" r="18" strokeWidth="1.1" />
      <path d={Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `M${(30 + Math.cos(a) * 18).toFixed(1)} ${(30 + Math.sin(a) * 18).toFixed(1)}L${(30 + Math.cos(a) * 25.5).toFixed(1)} ${(30 + Math.sin(a) * 25.5).toFixed(1)}`; }).join("")} strokeWidth="1.2" />
      <path d="M17.3 17.3 45 27 24 47Z" stroke="#fff1c8" strokeWidth="1.1" />
    </g>
    <circle cx="17.3" cy="17.3" r="3.6" fill="#ffce68" /><circle cx="45" cy="27" r="3.2" fill="#ff8a70" /><circle cx="24" cy="47" r="3" fill="#a9c8ff" />
  </svg>
);
