import { CAPITULOS } from "@/lib/desperto/capitulos";

const C = 400;
const ponto = (r: number, grau: number) => {
  const a = ((grau - 90) * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(1)} ${(C + r * Math.sin(a)).toFixed(1)}`;
};
const arco = (r: number, de: number, ate: number) => `M${ponto(r, de)}A${r} ${r} 0 0 1 ${ponto(r, ate)}`;
const FATIA = 360 / CAPITULOS.length;
const RISCOS = Array.from({ length: 84 }, (_, i) => `M${ponto(i % 12 === 0 ? 352 : 362, (i * 360) / 84)}L${ponto(372, (i * 360) / 84)}`).join("");

/** O sol atrás de Anúbis: um disco e as sete portas, que se acendem uma a uma e depois giram devagar. */
export function Halo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 800" aria-hidden className={`halo ${className}`} fill="none" stroke="currentColor">
      <defs>
        <radialGradient id="halo-sol">
          <stop offset="0" stopColor="var(--halo-sol)" stopOpacity=".95" />
          <stop offset=".55" stopColor="var(--halo-sol)" stopOpacity=".5" />
          <stop offset="1" stopColor="var(--halo-sol)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="halo-sol" cx={C} cy={C} r="300" fill="url(#halo-sol)" stroke="none" />
      <circle cx={C} cy={C} r="236" strokeWidth="1" opacity=".55" />
      <g className="halo-riscos"><path d={RISCOS} strokeWidth="1.4" opacity=".6" /></g>
      <g className="halo-portas">
        {CAPITULOS.map((c, i) => (
          <g key={c.n} className="halo-porta" style={{ animationDelay: `${1.1 + i * 0.16}s` }}>
            <path d={arco(300, i * FATIA + 4, (i + 1) * FATIA - 4)} strokeWidth="26" opacity=".2" />
            <path d={arco(313, i * FATIA + 4, (i + 1) * FATIA - 4)} strokeWidth="2.4" />
            <path d={arco(287, i * FATIA + 4, (i + 1) * FATIA - 4)} strokeWidth="1" opacity=".7" />
          </g>
        ))}
      </g>
    </svg>
  );
}
